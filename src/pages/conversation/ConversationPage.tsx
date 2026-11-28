import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_SCENARIOS } from '@/lib/mockData'
import { useAuthStore } from '@/store/authStore'
import { useConversationStore } from '@/store/conversationStore'
import { SESSION_DURATION_SECONDS } from '@/types'
import type { Scenario } from '@/types'

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');

  .conv-wrap {
    position: relative;
    overflow: hidden;
    padding: 32px 0 48px;
    font-family: 'DM Sans', sans-serif;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 28px;
  }

  .conv-orb1 {
    position: absolute;
    width: 500px; height: 500px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(157,78,221,.12) 0%, rgba(90,24,154,.05) 50%, transparent 70%);
    top: -140px; right: -160px;
    pointer-events: none;
    animation: convOrbPulse 6s ease-in-out infinite;
  }
  .conv-orb2 {
    position: absolute;
    width: 320px; height: 320px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(199,125,255,.09) 0%, transparent 70%);
    bottom: 40px; left: -100px;
    pointer-events: none;
    animation: convOrbPulse 8s ease-in-out infinite reverse;
  }

  @keyframes convOrbPulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50%       { opacity: .6; transform: scale(1.08); }
  }

  .conv-content {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 600px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
    animation: convFadeUp .8s cubic-bezier(.16,1,.3,1) both;
  }

  @keyframes convFadeUp {
    from { opacity: 0; transform: translateY(24px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  /* Scenario header */
  .conv-header {
    text-align: center;
  }
  .conv-title {
    font-size: 22px;
    font-weight: 700;
    color: #240046;
    letter-spacing: -.4px;
    margin: 0 0 6px;
  }
  .conv-setting {
    font-size: 13.5px;
    color: rgba(58,15,100,.5);
    margin: 0;
    max-width: 420px;
  }

  /* Timer */
  .conv-timer {
    font-size: 52px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    letter-spacing: -2px;
    background: linear-gradient(135deg, #5a189a 0%, #7b2cbf 45%, #9d4edd 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    line-height: 1;
  }
  .conv-timer-urgent {
    background: linear-gradient(135deg, #c0392b, #e74c3c);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  /* Transcript */
  .conv-transcript {
    width: 100%;
    min-height: 200px;
    max-height: 300px;
    background: rgba(255,255,255,0.72);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    border: 1px solid rgba(123,44,191,.1);
    border-radius: 20px;
    box-shadow: 0 2px 24px rgba(90,24,154,.06);
    padding: 20px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .conv-transcript-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    min-height: 160px;
    font-size: 13.5px;
    color: rgba(58,15,100,.4);
    font-family: 'DM Sans', sans-serif;
  }

  .conv-bubble-row {
    display: flex;
  }
  .conv-bubble-row-user { justify-content: flex-end; }
  .conv-bubble-row-assistant { justify-content: flex-start; }

  .conv-bubble {
    max-width: 80%;
    border-radius: 16px;
    padding: 10px 16px;
    font-size: 14px;
    line-height: 1.5;
    font-family: 'DM Sans', sans-serif;
  }
  .conv-bubble-user {
    background: linear-gradient(135deg, #7b2cbf, #9d4edd);
    color: #fff;
    border-bottom-right-radius: 4px;
  }
  .conv-bubble-assistant {
    background: rgba(255,255,255,0.9);
    border: 1px solid rgba(123,44,191,.12);
    color: #240046;
    border-bottom-left-radius: 4px;
  }

  /* Controls */
  .conv-controls {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .conv-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 12px 28px;
    background: linear-gradient(135deg, #7b2cbf, #9d4edd);
    color: #fff;
    border: none;
    border-radius: 50px;
    font-family: 'DM Sans', sans-serif;
    font-weight: 600;
    font-size: 15px;
    cursor: pointer;
    transition: transform .18s, box-shadow .18s, opacity .18s;
    box-shadow: 0 4px 24px rgba(157,78,221,.32);
  }
  .conv-btn:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 36px rgba(157,78,221,.46);
  }
  .conv-btn:disabled {
    opacity: .55;
    cursor: not-allowed;
  }

  .conv-btn-secondary {
    background: rgba(255,255,255,0.82);
    backdrop-filter: blur(12px);
    color: #7b2cbf;
    border: 1.5px solid rgba(123,44,191,.22);
    box-shadow: 0 2px 12px rgba(90,24,154,.08);
  }
  .conv-btn-secondary:hover:not(:disabled) {
    background: rgba(255,255,255,0.96);
    box-shadow: 0 6px 24px rgba(90,24,154,.14);
  }

  .conv-btn-end {
    background: linear-gradient(135deg, #c0392b, #e74c3c);
    box-shadow: 0 4px 20px rgba(231,76,60,.28);
  }
  .conv-btn-end:hover:not(:disabled) {
    box-shadow: 0 8px 32px rgba(231,76,60,.44);
  }

  /* Mic indicator */
  .conv-mic-dot {
    display: inline-block;
    width: 8px; height: 8px;
    border-radius: 50%;
    background: #fff;
    animation: micPulse 1.2s ease-in-out infinite;
  }
  .conv-btn-secondary .conv-mic-dot {
    background: #7b2cbf;
  }
  @keyframes micPulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50%       { opacity: .5; transform: scale(1.3); }
  }
`

/**
 * Loads a scenario and renders the timed roleplay session interface.
 *
 * @remarks Accepts no props; reads the scenario ID from the route and session state from the store.
 * @returns The scenario, transcript, timer, and session controls.
 */
export function ConversationPage() {
  const { id: scenarioId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user: _user } = useAuthStore()
  const { status, transcript, elapsedSeconds, isMicActive, setStatus, setConversationId, setScenarioId, appendMessage, setElapsedSeconds, setMicActive, reset } = useConversationStore()

  const [scenario, setScenario] = useState<Scenario | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!scenarioId) return

    if (MOCK_MODE) {
      const found = MOCK_SCENARIOS.find((s) => s.id === scenarioId) ?? MOCK_SCENARIOS[0]
      setScenario(found)
    } else {
      supabase.from('scenarios').select('*').eq('id', scenarioId).single().then(({ data }) => {
        setScenario(data as Scenario)
      })
    }

    setScenarioId(scenarioId)
    return () => reset()
  }, [scenarioId])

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
  }, [status, elapsedSeconds])

  /**
   * Starts a mock or Supabase-backed conversation and initializes its first reply.
   *
   * @returns A promise that resolves after the session starts or a start error is handled.
   */
  async function startSession() {
    if (!scenarioId) return
    setStatus('connecting')

    if (MOCK_MODE) {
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
      return
    }

    try {
      const { data, error } = await supabase.functions.invoke('create-conversation-session', {
        body: { scenario_id: scenarioId },
      })

      if (error) throw error

      setConversationId(data.conversation_id)
      setStatus('active')
      setMicActive(true)

      appendMessage({
        role: 'assistant',
        content: '¡Hola! ¿En qué te puedo ayudar hoy?',
        timestamp: new Date().toISOString(),
      })
    } catch (err) {
      console.error('Failed to start session:', err)
      setStatus('idle')
    }
  }

  /**
   * Ends the current session, persists its transcript, requests feedback, and navigates.
   *
   * @returns A promise that resolves after session completion handling.
   */
  async function endSession() {
    if (timerRef.current) clearInterval(timerRef.current)
    setStatus('ending')
    setMicActive(false)

    const { conversationId } = useConversationStore.getState()

    if (MOCK_MODE) {
      setTimeout(() => navigate('/feedback/mock-conversation-id'), 600)
      return
    }

    if (conversationId) {
      await supabase.from('conversations').update({
        ended_at: new Date().toISOString(),
        duration_seconds: elapsedSeconds,
        transcript: transcript,
      }).eq('id', conversationId)

      await supabase.functions.invoke('generate-feedback', {
        body: { conversation_id: conversationId },
      })

      navigate(`/feedback/${conversationId}`)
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
      <style>{STYLES}</style>
      <div className="conv-wrap">
        <div className="conv-orb1" />
        <div className="conv-orb2" />

        <div className="conv-content">
          {scenario && (
            <div className="conv-header">
              <h1 className="conv-title">{scenario.title}</h1>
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
