interface ServerMessage {
  setupComplete?: object
  goAway?: object
  toolCall?: { functionCalls: { id: string; name: string }[] }
  toolCallCancellation?: { ids: string[] }
  serverContent?: {
    inputTranscription?: { text?: string; finished?: boolean }
    outputTranscription?: { text?: string; finished?: boolean }
    modelTurn?: { parts: { inlineData?: { data: string; mimeType?: string } }[] }
    interrupted?: boolean
    turnComplete?: boolean
  }
}

interface LiveCallbacks {
  ready: () => void
  speaking: (value: boolean) => void
  caption?: (text: string) => void
  turn: (role: 'assistant' | 'user', text: string, partial: boolean) => void
  disconnected: () => void
  completed: () => void
}

const endpoint = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained'

export class GeminiLive {
  private socket?: WebSocket
  private mic?: MediaStream
  private worklet?: AudioWorkletNode
  private source?: MediaStreamAudioSourceNode
  private output = new Set<AudioBufferSourceNode>()
  private outputTime = 0
  private inputText = ''
  private outputText = ''
  private outputComplete = false
  private playedOutput = false
  private endingCallId?: string
  private closed = false
  private ready = false
  private muted = false
  private setupTimeout?: ReturnType<typeof setTimeout>
  private audio: AudioContext
  private callbacks: LiveCallbacks

  constructor(audio: AudioContext, callbacks: LiveCallbacks) {
    this.audio = audio
    this.callbacks = callbacks
  }

  async prepare() {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    })
    if (this.closed) {
      stream.getTracks().forEach(track => track.stop())
      return
    }
    this.mic = stream
    await this.audio.resume()
    await this.audio.audioWorklet.addModule(`${import.meta.env.BASE_URL}live-mic.js`)
    if (this.closed) return
    this.source = this.audio.createMediaStreamSource(stream)
    this.worklet = new AudioWorkletNode(this.audio, 'live-mic', { numberOfOutputs: 0 })
    this.source.connect(this.worklet)
    this.worklet.port.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => {
      if (!this.ready || this.muted || (this.socket?.bufferedAmount ?? 0) > 256_000) return
      const bytes = String.fromCharCode(...new Uint8Array(data))
      this.send({ realtimeInput: { audio: {
        data: btoa(bytes), mimeType: `audio/pcm;rate=${this.audio.sampleRate}`,
      } } })
    }
  }

  connect(token: string, model: string) {
    if (this.closed) return
    const socket = new WebSocket(`${endpoint}?access_token=${encodeURIComponent(token)}`)
    this.socket = socket
    socket.binaryType = 'arraybuffer'
    socket.onopen = () => this.send({ setup: { model } })
    socket.onmessage = ({ data }) => {
      try {
        const json = typeof data === 'string' ? data : new TextDecoder().decode(data)
        this.receive(JSON.parse(json))
      } catch {
        this.callbacks.disconnected()
      }
    }
    socket.onerror = socket.onclose = () => {
      if (!this.closed) this.callbacks.disconnected()
    }
    this.setupTimeout = setTimeout(() => this.callbacks.disconnected(), 15_000)
  }

  private send(message: object) {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message))
  }

  private receive(message: ServerMessage) {
    if (this.closed) return
    if (message.setupComplete && !this.ready) {
      clearTimeout(this.setupTimeout)
      this.ready = true
      this.callbacks.ready()
      this.send({ realtimeInput: { text: 'Empieza la conversación con el saludo indicado para este escenario.' } })
    }
    if (message.goAway) {
      this.callbacks.disconnected()
      return
    }
    if (message.toolCallCancellation?.ids.includes(this.endingCallId ?? '')) {
      this.endingCallId = undefined
    }
    if (message.toolCall) {
      const functionResponses = message.toolCall.functionCalls.map(({ id, name }) => {
        if (name !== 'end_scenario') return { id, name, response: { error: 'Unknown tool' } }
        this.endingCallId = id
        return { id, name, response: { instruction: 'Say your brief final farewell aloud now.' } }
      })
      this.send({ toolResponse: { functionResponses } })
    }
    const content = message.serverContent
    if (!content) return
    if (content.interrupted) this.stopPlayback()
    this.inputText += content.inputTranscription?.text ?? ''
    if (content.inputTranscription?.finished) this.flush('user', false)
    if (content.outputTranscription?.text) {
      this.outputText += content.outputTranscription.text
      this.callbacks.caption?.(this.outputText.trim())
    }
    if (content.modelTurn || content.outputTranscription || content.turnComplete) this.flush('user', false)
    if (!content.interrupted) {
      for (const part of content.modelTurn?.parts ?? []) {
        if (part.inlineData?.mimeType?.startsWith('audio/pcm')) this.play(part.inlineData.data)
      }
    }
    if (content.interrupted) {
      this.endingCallId = undefined
      this.flush('assistant', true)
    } else if (content.turnComplete) {
      this.outputComplete = true
      this.finishOutput()
    }
  }

  private flush(role: 'assistant' | 'user', partial: boolean) {
    const text = role === 'user' ? this.inputText : this.outputText
    if (role === 'user') this.inputText = ''
    else {
      this.outputText = ''
      this.outputComplete = false
      this.playedOutput = false
    }
    if (text.trim()) this.callbacks.turn(role, text.trim(), partial)
  }

  private finishOutput() {
    if (!this.outputComplete || this.output.size) return
    const completed = this.endingCallId && this.playedOutput && this.outputText.trim()
    this.flush('assistant', false)
    if (completed) {
      this.endingCallId = undefined
      this.callbacks.completed()
    }
  }

  private play(encoded: string) {
    const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0))
    if (bytes.length < 2 || this.audio.state === 'closed') return
    const pcm = new DataView(bytes.buffer)
    const buffer = this.audio.createBuffer(1, Math.floor(bytes.length / 2), 24_000)
    const samples = buffer.getChannelData(0)
    for (let index = 0; index < samples.length; index++) {
      samples[index] = pcm.getInt16(index * 2, true) / 32768
    }
    const source = this.audio.createBufferSource()
    source.buffer = buffer
    source.connect(this.audio.destination)
    const wasSilent = this.output.size === 0
    this.output.add(source)
    this.playedOutput = true
    source.onended = () => {
      this.output.delete(source)
      source.disconnect()
      if (this.output.size === 0 && !this.closed) {
        this.callbacks.speaking(false)
        this.finishOutput()
      }
    }
    this.outputTime = Math.max(this.outputTime, this.audio.currentTime + 0.015)
    source.start(this.outputTime)
    this.outputTime += buffer.duration
    if (wasSilent) this.callbacks.speaking(true)
  }

  private stopPlayback() {
    for (const source of this.output) {
      source.onended = null
      source.stop()
      source.disconnect()
    }
    this.output.clear()
    this.outputTime = 0
    if (!this.closed) this.callbacks.speaking(false)
  }

  setMuted(muted: boolean) {
    this.muted = muted
    this.mic?.getAudioTracks().forEach(track => { track.enabled = !muted })
    if (muted) this.send({ realtimeInput: { audioStreamEnd: true } })
  }

  close() {
    if (this.closed) return
    this.closed = true
    clearTimeout(this.setupTimeout)
    this.flush('user', true)
    this.flush('assistant', true)
    this.mic?.getTracks().forEach(track => track.stop())
    this.source?.disconnect()
    this.worklet?.port.close()
    this.socket?.close()
    this.stopPlayback()
    void this.audio.close()
  }
}
