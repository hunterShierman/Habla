import { scenarioTitle } from '@/lib/scenarioTitle'
import { useCallback, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { MOCK_MODE } from '@/lib/supabase'
import { MOCK_SCENARIOS } from '@/lib/mockData'
import { useConversationStore } from '@/store/conversationStore'
import { SESSION_DURATION_SECONDS } from '@/types'
import { CAFE_SCENARIO_ID } from '@/lib/liveSessions'
import { LiveConversationPage } from './LiveConversationPage'
import './ConversationPage.css'


/**
 * Loads a scenario and renders the timed roleplay session interface.
 *
 * @remarks Accepts no props; reads the scenario ID from the route and session state from the store.
 * @returns The scenario, transcript, timer, and session controls.
 */
export function ConversationPage() {
  const { id } = useParams()
  if (!MOCK_MODE && id === CAFE_SCENARIO_ID) return <LiveConversationPage />
  if (!MOCK_MODE) return <p>This scenario is unavailable.</p>
  return <DemoConversationPage key={id} />
}

function DemoConversationPage() {
  const { id: scenarioId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { status, transcript, elapsedSeconds, isMicActive, setStatus, setConversationId, setScenarioId, appendMessage, setElapsedSeconds, setMicActive, reset } = useConversationStore()

  const scenario = scenarioId
    ? MOCK_SCENARIOS.find((item) => item.id === scenarioId) ?? MOCK_SCENARIOS[0]
    : null
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const endSession = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    setStatus('ending')
    setMicActive(false)
    setTimeout(() => navigate('/feedback/mock-conversation-id'), 600)
  }, [navigate, setMicActive, setStatus])

  useEffect(() => {
    if (!scenarioId) return

    setScenarioId(scenarioId)
    return () => reset()
  }, [scenarioId, setScenarioId, reset])

  useEffect(() => {
    if (status === 'active') {
      timerRef.current = setInterval(() => {
        setElapsedSeconds(elapsedSeconds + 1)
        if (elapsedSeconds + 1 >= SESSION_DURATION_SECONDS) {
          endSession()
        }
      }, 1000)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [status, elapsedSeconds, setElapsedSeconds, endSession])

  /**
   * Starts a demo conversation and initializes its first reply.
   *
   * @returns A promise that resolves after the session starts or a start error is handled.
   */
  async function startSession() {
    if (!scenarioId) return
    setStatus('connecting')

    {
      setTimeout(() => {
        setConversationId('mock-conversation-id')
        setStatus('active')
        setMicActive(true)
        appendMessage({
          role: 'assistant',
          content: '¡Hola! ¿En qué te puedo ayudar hoy?',
          timestamp: new Date().toISOString(),
        })
        setTimeout(() => {
          appendMessage({
            role: 'user',
            content: 'Hola, quiero una mesa para dos personas.',
            timestamp: new Date().toISOString(),
          })
          appendMessage({
            role: 'assistant',
            content: '¡Claro que sí! ¿Tienen reserva o es sin reserva?',
            timestamp: new Date().toISOString(),
          })
        }, 1500)
      }, 800)
    }
  }

  /**
   * Formats remaining session time as a zero-padded minute:second string.
   *
   * @param seconds Elapsed session time in seconds.
   * @returns Remaining time in `MM:SS` format.
   */
  const formatTime = (seconds: number) => {
    const remaining = SESSION_DURATION_SECONDS - seconds
    const m = Math.floor(remaining / 60).toString().padStart(2, '0')
    const s = (remaining % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  const remaining = SESSION_DURATION_SECONDS - elapsedSeconds
  const isUrgent = remaining <= 60

  return (
    <>
      <div className="conv-wrap">
        <div className="conv-orb1" />
        <div className="conv-orb2" />

        <div className="conv-content">
          {scenario && (
            <div className="conv-header">
              <h1 className="conv-title">{scenarioTitle(scenario.title)}</h1>
              <p className="conv-setting">{scenario.setting}</p>
            </div>
          )}

          <div className={`conv-timer${isUrgent ? ' conv-timer-urgent' : ''}`}>
            {formatTime(elapsedSeconds)}
          </div>

          <div className="conv-transcript">
            {transcript.length === 0 ? (
              <div className="conv-transcript-empty">
                {status === 'idle' ? 'Press Start to begin your conversation' : 'Connecting…'}
              </div>
            ) : (
              transcript.map((msg, i) => (
                <div key={i} className={`conv-bubble-row conv-bubble-row-${msg.role}`}>
                  <div className={`conv-bubble conv-bubble-${msg.role}`}>
                    {msg.content}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="conv-controls">
            {status === 'idle' && (
              <button className="conv-btn" onClick={startSession}>
                Start Conversation
              </button>
            )}
            {status === 'connecting' && (
              <button className="conv-btn" disabled>Connecting…</button>
            )}
            {status === 'active' && (
              <>
                <button
                  className={`conv-btn${isMicActive ? '' : ' conv-btn-secondary'}`}
                  onClick={() => setMicActive(!isMicActive)}
                >
                  <span className="conv-mic-dot" />
                  {isMicActive ? 'Mute' : 'Unmute'}
                </button>
                <button className="conv-btn conv-btn-end" onClick={endSession}>
                  End Session
                </button>
              </>
            )}
            {status === 'ending' && (
              <button className="conv-btn" disabled>Saving…</button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
