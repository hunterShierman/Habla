import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { GeminiLive } from '@/lib/geminiLive'
import { liveRequest, scenarioAsset } from '@/lib/liveSessions'
import type { LiveScenario, LiveSession, LiveTurn } from '@/lib/liveSessions'
import { scenarioTitle } from '@/lib/scenarioTitle'
import { useLiveScenarios } from '@/lib/useLiveScenarios'

type Phase = 'idle' | 'connecting' | 'active' | 'saving' | 'ended'
type Outcome = 'completed' | 'abandoned'
type TranscriptTurn = Pick<LiveTurn, 'id' | 'role' | 'content' | 'partial'>

interface Attempt {
  live: GeminiLive
  id?: string
  startedAt?: number
  duration: number
  timer?: ReturnType<typeof setInterval>
  cancelled: boolean
  ended?: { status: Outcome; duration_seconds: number }
  pending: Map<string, LiveTurn>
  sequence: number
  writes: Promise<void>
}

function Transcript({ turns, partner, panelRef }: { turns: TranscriptTurn[]; partner: string; panelRef: Ref<HTMLDivElement> }) {
  return <div className="conv-transcript" ref={panelRef} aria-label="Conversation transcript">
    {turns.length === 0 && <p className="conv-transcript-empty">Your conversation will appear here.</p>}
    {turns.map(turn => <div key={turn.id} className={`conv-bubble-row conv-bubble-row-${turn.role}`}>
      <div className={`conv-bubble conv-bubble-${turn.role}`}>
        <strong>{turn.role === 'user' ? 'You' : partner}{turn.partial && ' (partial)'}</strong>
        <div lang="es">{turn.content}</div>
      </div>
    </div>)}
  </div>
}

function queueTurn(attempt: Attempt, turn: LiveTurn) {
  attempt.pending.set(turn.id, turn)
  attempt.writes = attempt.writes.then(async () => {
    await liveRequest(`/${attempt.id}/turns`, { method: 'POST', body: JSON.stringify(turn) })
    attempt.pending.delete(turn.id)
  }).catch(() => {
    // Keep failed writes for the final save.
  })
}

async function persistEnd(attempt: Attempt) {
  if (!attempt.id || !attempt.ended) return
  await attempt.writes
  for (const turn of attempt.pending.values()) queueTurn(attempt, turn)
  await attempt.writes
  if (attempt.pending.size && attempt.ended.status === 'completed') {
    throw new Error('Some turns could not be saved.')
  }
  await liveRequest(`/${attempt.id}`, {
    method: 'PATCH', body: JSON.stringify(attempt.ended), keepalive: true,
  })
  if (attempt.pending.size) throw new Error('Some turns could not be saved.')
}

function stop(attempt: Attempt, status: Outcome) {
  if (attempt.ended) return
  attempt.ended = {
    status,
    duration_seconds: attempt.startedAt
      ? Math.min(attempt.duration, Math.floor((Date.now() - attempt.startedAt) / 1000))
      : 0,
  }
  clearInterval(attempt.timer)
  attempt.live.close()
}

export function LiveConversationPage() {
  const { id } = useParams()
  const { scenarios, loading, error, retry } = useLiveScenarios()
  const scenario = scenarios.find(item => item.id === id)
  if (loading) return <p role="status">Loading scenario…</p>
  if (error) return <div role="alert"><p>{error}</p><Button onClick={retry}>Try again</Button></div>
  if (!scenario) return <p>This scenario is unavailable.</p>
  return <LiveAttempt scenario={scenario} />
}

function LiveAttempt({ scenario }: { scenario: LiveScenario }) {
  const navigate = useNavigate()
  const active = useRef<Attempt | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [remaining, setRemaining] = useState(scenario.duration_seconds)
  const [speaking, setSpeaking] = useState(false)
  const [muted, setMuted] = useState(false)
  const [turns, setTurns] = useState<LiveTurn[]>([])
  const [liveCaption, setLiveCaption] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    function leave() {
      const attempt = active.current
      if (!attempt) return
      active.current = null
      attempt.cancelled = true
      stop(attempt, 'abandoned')
      void persistEnd(attempt).catch(() => undefined)
    }
    window.addEventListener('pagehide', leave)
    return () => {
      window.removeEventListener('pagehide', leave)
      leave()
    }
  }, [])

  async function save(attempt: Attempt) {
    if (!attempt.id) {
      active.current = null
      setPhase('idle')
      return
    }
    setPhase('saving')
    try {
      await persistEnd(attempt)
      if (attempt.cancelled) return
      active.current = null
      navigate(`/sessions/${attempt.id}`, {
        replace: true,
        state: { generateFeedback: attempt.ended?.status === 'completed' },
      })
    } catch {
      if (!attempt.cancelled) {
        setNotice('The transcript could not be fully saved. Try saving again.')
        setPhase('ended')
      }
    }
  }

  function finish(attempt: Attempt, status: Outcome) {
    if (attempt.ended || attempt.cancelled) return
    stop(attempt, status)
    void save(attempt)
  }

  async function start() {
    if (active.current) return
    setNotice('')
    setTurns([])
    setLiveCaption('')
    setMuted(false)
    setSpeaking(false)
    setRemaining(scenario.duration_seconds)
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      setNotice('Microphone access requires a supported browser on HTTPS or localhost.')
      return
    }
    setPhase('connecting')
    const audio = new AudioContext()
    void audio.resume().catch(() => undefined)
    const live = new GeminiLive(audio, {
      ready() {
        attempt.startedAt = Date.now()
        const deadline = attempt.startedAt + attempt.duration * 1000
        setRemaining(attempt.duration)
        setPhase('active')
        attempt.timer = setInterval(() => {
          const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
          setRemaining(seconds)
          if (seconds === 0) finish(attempt, 'completed')
        }, 250)
        attempt.writes = liveRequest(`/${attempt.id}/ready`, { method: 'POST' }).catch(() => {
          finish(attempt, 'abandoned')
        })
      },
      speaking: setSpeaking,
      caption(text) {
        if (!attempt.cancelled) setLiveCaption(text)
      },
      turn(role, content, partial) {
        if (!attempt.id) return
        const turn = { id: crypto.randomUUID(), sequence: attempt.sequence++, role, content, partial }
        if (!attempt.cancelled) {
          setTurns(current => [...current, turn])
          if (role === 'assistant') setLiveCaption('')
        }
        queueTurn(attempt, turn)
      },
      disconnected() { finish(attempt, 'abandoned') },
      completed() { finish(attempt, 'completed') },
    })
    const attempt: Attempt = {
      live, duration: scenario.duration_seconds, cancelled: false, pending: new Map(), sequence: 0, writes: Promise.resolve(),
    }
    active.current = attempt
    try {
      await live.prepare()
      if (attempt.cancelled) return
      const session = await liveRequest<LiveSession>('', {
        method: 'POST', body: JSON.stringify({ scenario_id: scenario.id }),
      })
      attempt.id = session.id
      attempt.duration = session.duration_seconds
      if (attempt.cancelled) {
        await persistEnd(attempt)
        return
      }
      live.connect(session.token, session.model)
    } catch (error) {
      if (attempt.cancelled) return
      stop(attempt, 'abandoned')
      void persistEnd(attempt).catch(() => undefined)
      active.current = null
      setPhase('idle')
      const denied = error instanceof DOMException && error.name === 'NotAllowedError'
      setNotice(denied
        ? 'Allow microphone access in your browser, then try again.'
        : error instanceof Error && !(error instanceof DOMException)
          ? error.message : 'Could not start the microphone. Check that it is connected and try again.')
    }
  }

  const status = phase === 'connecting' ? 'Connecting…'
    : phase === 'active' ? (speaking ? `${scenario.partner_name} speaking` : muted ? 'Mic off' : 'Listening')
    : phase === 'saving' ? 'Saving your transcript…' : ''

  return <LiveConversationView scenario={scenario} remaining={remaining} status={status} speaking={phase === 'active' && speaking} notice={notice} turns={turns} liveCaption={liveCaption}>
    {phase === 'idle' && <Button onClick={() => void start()}>Start conversation</Button>}
    {phase === 'active' && <LiveControls muted={muted} onToggleMute={() => {
      active.current?.live.setMuted(!muted)
      setMuted(!muted)
    }} onEnd={() => {
      if (active.current) finish(active.current, 'abandoned')
    }} />}
    {phase === 'connecting' && <Button variant="outline" onClick={() => {
      const attempt = active.current
      if (!attempt) return
      attempt.cancelled = true
      stop(attempt, 'abandoned')
      void persistEnd(attempt).catch(() => undefined)
      active.current = null
      setPhase('idle')
    }}>Cancel</Button>}
    {phase === 'ended' && <Button onClick={() => {
      if (active.current) void save(active.current)
    }}>Retry save</Button>}
  </LiveConversationView>
}

interface LiveConversationViewProps {
  scenario: Pick<LiveScenario, 'title' | 'background' | 'cefr_level' | 'duration_seconds' | 'role_description' | 'partner_name'>
  remaining: number
  status: string
  speaking?: boolean
  notice?: string
  turns: TranscriptTurn[]
  liveCaption?: string
  children: ReactNode
}

function LiveConversationView({ scenario, remaining, status, speaking, notice, turns, liveCaption, children }: LiveConversationViewProps) {
  const captionRef = useRef<HTMLDivElement>(null)
  const transcriptRef = useRef<HTMLDivElement>(null)
  const caption = liveCaption || turns.findLast(turn => turn.role === 'assistant')?.content

  useLayoutEffect(() => {
    const panel = captionRef.current
    if (panel) panel.scrollTop = panel.scrollHeight
  }, [caption])

  function scrollTranscriptToBottom() {
    const panel = transcriptRef.current
    if (panel) panel.scrollTop = panel.scrollHeight
  }

  useLayoutEffect(scrollTranscriptToBottom, [turns])

  return <div className="conv-wrap conv-wrap-live">
    {scenario.background && <div
      aria-hidden="true"
      className="conv-scenario-background"
      style={{ backgroundImage: `url("${scenarioAsset(scenario.background)}")` }}
    />}
    <header className="conv-header conv-live-header">
      <h1 className="conv-title">{scenarioTitle(scenario.title)}</h1>
      <p className="conv-setting">{scenario.cefr_level} · {Math.ceil(scenario.duration_seconds / 60)} min</p>
      <p>{scenario.role_description}</p>
    </header>
    <div className="conv-content">
      {caption && <div className="conv-live-caption" ref={captionRef}>
        <strong>{scenario.partner_name}</strong>
        <p lang="es">{caption}</p>
      </div>}
      {notice && <p role="alert">{notice}</p>}
      <div className="conv-live-footer">
        <div className="conv-live-meta">
          <p className="conv-live-status" role="status">
            {status && <span aria-hidden="true" className={`conv-live-wave${speaking ? ' conv-live-wave-speaking' : ''}`}>
              <span /><span /><span />
            </span>}
            {status}
          </p>
          <span className={`conv-live-timer${remaining <= 30 ? ' conv-live-timer-urgent' : ''}`}>
            {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')} left
          </span>
        </div>
        <div className="conv-controls">{children}</div>
      </div>
      {turns.length > 0 && <details className="conv-live-transcript" onToggle={event => {
        if (event.currentTarget.open) scrollTranscriptToBottom()
      }}>
        <summary><span className="conv-show-transcript">Show transcript</span><span className="conv-hide-transcript">Hide transcript</span></summary>
        <Transcript turns={turns} partner={scenario.partner_name} panelRef={transcriptRef} />
      </details>}
    </div>
  </div>
}

function LiveControls({ muted, onToggleMute, onEnd }: {
  muted: boolean
  onToggleMute: () => void
  onEnd: () => void
}) {
  return <>
    <Button variant="outline" className="conv-live-mute" onClick={onToggleMute}>{muted ? 'Unmute mic' : 'Mute mic'}</Button>
    <Button variant="destructive" className="conv-live-end" onClick={onEnd}>End session</Button>
  </>
}

const previewTurns: TranscriptTurn[] = [
  { id: '1', role: 'assistant', content: '¡Hola! ¿Qué le gustaría pedir?', partial: false },
  { id: '2', role: 'user', content: '¿Qué me recomienda para almorzar?', partial: false },
  { id: '3', role: 'assistant', content: 'Le recomiendo la tortilla española. ¿Quiere probarla?', partial: false },
]

export function LiveConversationPreview() {
  const [muted, setMuted] = useState(false)
  const [ended, setEnded] = useState(false)

  return <LiveConversationView
    scenario={{
      title: 'Order lunch at a café', background: 'scenario backgrounds/cafe background.jpg',
      cefr_level: 'B1', duration_seconds: 300, partner_name: 'Waiter',
      role_description: "You're a customer at a neighborhood café in Madrid.",
    }}
    remaining={ended ? 300 : 274}
    status={ended ? 'Preview ended' : muted ? 'Mic off' : 'Listening'}
    turns={ended ? [] : previewTurns}
  >
    {ended ? <Button onClick={() => { setMuted(false); setEnded(false) }}>Restart preview</Button>
      : <LiveControls muted={muted} onToggleMute={() => setMuted(!muted)} onEnd={() => setEnded(true)} />}
  </LiveConversationView>
}
