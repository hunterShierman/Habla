import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import { GeminiLive } from '@/lib/geminiLive'
import { CAFE_DURATION_SECONDS, CAFE_SCENARIO_ID, liveRequest } from '@/lib/liveSessions'
import type { LiveSession, LiveTurn } from '@/lib/liveSessions'

const scenarioBackgrounds: Partial<Record<string, string>> = {
  [CAFE_SCENARIO_ID]: 'cafe background.jpg',
}

type Phase = 'idle' | 'connecting' | 'active' | 'saving' | 'ended'
type Outcome = 'completed' | 'abandoned'
type TranscriptTurn = Pick<LiveTurn, 'id' | 'role' | 'content' | 'partial'>

interface Attempt {
  live: GeminiLive
  id?: string
  startedAt?: number
  timer?: ReturnType<typeof setInterval>
  cancelled: boolean
  ended?: { status: Outcome; duration_seconds: number }
  pending: Map<string, LiveTurn>
  sequence: number
  writes: Promise<void>
}

function Transcript({ turns }: { turns: TranscriptTurn[] }) {
  return <div className="conv-transcript" aria-label="Conversation transcript">
    {turns.length === 0 && <p className="conv-transcript-empty">Your conversation will appear here.</p>}
    {turns.map(turn => <div key={turn.id} className={`conv-bubble-row conv-bubble-row-${turn.role}`}>
      <div className={`conv-bubble conv-bubble-${turn.role}`}>
        <strong>{turn.role === 'user' ? 'You' : 'Waiter'}{turn.partial && ' (partial)'}</strong>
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
      ? Math.min(CAFE_DURATION_SECONDS, Math.floor((Date.now() - attempt.startedAt) / 1000))
      : 0,
  }
  clearInterval(attempt.timer)
  attempt.live.close()
}

export function LiveConversationPage() {
  const navigate = useNavigate()
  const { id: scenarioId } = useParams()
  const active = useRef<Attempt | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [remaining, setRemaining] = useState(CAFE_DURATION_SECONDS)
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
      navigate(`/sessions/${attempt.id}`, { replace: true })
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
    if (status === 'abandoned') setNotice('The voice connection ended.')
    void save(attempt)
  }

  async function start() {
    if (active.current) return
    setNotice('')
    setTurns([])
    setLiveCaption('')
    setMuted(false)
    setSpeaking(false)
    setRemaining(CAFE_DURATION_SECONDS)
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
        const deadline = attempt.startedAt + sessionDuration * 1000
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
      live, cancelled: false, pending: new Map(), sequence: 0, writes: Promise.resolve(),
    }
    let sessionDuration = CAFE_DURATION_SECONDS
    active.current = attempt
    try {
      await live.prepare()
      if (attempt.cancelled) return
      const session = await liveRequest<LiveSession>('', {
        method: 'POST', body: JSON.stringify({ scenario_id: CAFE_SCENARIO_ID }),
      })
      attempt.id = session.id
      sessionDuration = session.duration_seconds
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
    : phase === 'active' ? (speaking ? 'Waiter speaking' : muted ? 'Mic off' : 'Listening')
    : phase === 'saving' ? 'Saving your transcript…' : ''

  return <LiveConversationView scenarioId={scenarioId} remaining={remaining} status={status} speaking={phase === 'active' && speaking} notice={notice} turns={turns} liveCaption={liveCaption}>
    {phase === 'idle' && <Button onClick={() => void start()}>Start conversation</Button>}
    {phase === 'active' && <LiveControls muted={muted} onToggleMute={() => {
      active.current?.live.setMuted(!muted)
      setMuted(!muted)
    }} onEnd={() => {
      if (active.current) finish(active.current, 'completed')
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
  scenarioId?: string
  remaining: number
  status: string
  speaking?: boolean
  notice?: string
  turns: TranscriptTurn[]
  liveCaption?: string
  children: ReactNode
}

function LiveConversationView({ scenarioId, remaining, status, speaking, notice, turns, liveCaption, children }: LiveConversationViewProps) {
  const background = scenarioId ? scenarioBackgrounds[scenarioId] : undefined
  const caption = liveCaption || turns.findLast(turn => turn.role === 'assistant')?.content

  return <div className="conv-wrap conv-wrap-live">
    {background && <div
      aria-hidden="true"
      className="conv-scenario-background"
      style={{ backgroundImage: `url("${import.meta.env.BASE_URL}scenario%20backgrounds/${encodeURIComponent(background)}")` }}
    />}
    <header className="conv-header conv-live-header">
      <h1 className="conv-title">Order lunch at a café</h1>
      <p className="conv-setting">B1 · 5 min</p>
      <p>Ask for a recommendation, check an ingredient, and place your order.</p>
    </header>
    <div className="conv-content">
      {caption && <div className="conv-live-caption">
        <strong>Waiter</strong>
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
      {turns.length > 0 && <details className="conv-live-transcript">
        <summary><span className="conv-show-transcript">Show transcript</span><span className="conv-hide-transcript">Hide transcript</span></summary>
        <Transcript turns={turns} />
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
    scenarioId={CAFE_SCENARIO_ID}
    remaining={ended ? CAFE_DURATION_SECONDS : 274}
    status={ended ? 'Preview ended' : muted ? 'Mic off' : 'Listening'}
    turns={ended ? [] : previewTurns}
  >
    {ended ? <Button onClick={() => { setMuted(false); setEnded(false) }}>Restart preview</Button>
      : <LiveControls muted={muted} onToggleMute={() => setMuted(!muted)} onEnd={() => setEnded(true)} />}
  </LiveConversationView>
}

export function LiveSessionRecap() {
  const { sessionId } = useParams()
  const [result, setResult] = useState<{ status: string; turns: TranscriptTurn[] }>()
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    liveRequest<{ status: string; turns: TranscriptTurn[] }>(`/${sessionId}`, { signal: controller.signal })
      .then(setResult)
      .catch(() => {
        if (!controller.signal.aborted) setError('Could not load this transcript. Refresh to try again.')
      })
    return () => controller.abort()
  }, [sessionId])
  return <div className="conv-wrap"><div className="conv-content">
    <h1 className="conv-title">{result?.status === 'completed' ? 'Session complete' : 'Session transcript'}</h1>
    {result?.status === 'abandoned' && <p>The voice connection ended. You can start a new session.</p>}
    {error && <p role="alert">{error}</p>}
    {!result && !error && <p role="status">Loading transcript…</p>}
    {result && <Transcript turns={result.turns} />}
    <div className="conv-controls">
      <Link className={buttonVariants()} to={`/scenarios/${CAFE_SCENARIO_ID}`}>Practice again</Link>
      <Link className={buttonVariants({ variant: 'outline' })} to="/dashboard">Back to dashboard</Link>
    </div>
  </div></div>
}
