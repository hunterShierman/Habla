import { scenarioTitle } from '@/lib/scenarioTitle'
import { useCallback, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { MOCK_MODE } from '@/lib/supabase'
import { GUEST_MODE } from '@/lib/guest'
import { MOCK_SCENARIOS } from '@/lib/mockData'
import { useConversationStore } from '@/store/conversationStore'
import { SESSION_DURATION_SECONDS } from '@/types'
import { LiveConversationPage } from './LiveConversationPage'
import { conversationContent, conversationControls, conversationFrame, conversationSetting, conversationTitle } from './conversationStyles'
import { cn } from '@/lib/utils'


const demoButton = 'conv-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-7 py-3 text-[15px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-55'

/**
 * Loads a scenario and renders the timed roleplay session interface.
 *
 * @remarks Accepts no props; reads the scenario ID from the route and session state from the store.
 * @returns The scenario, transcript, timer, and session controls.
 */
export function ConversationPage() {
  const { id } = useParams()
  if (GUEST_MODE || !MOCK_MODE) return <LiveConversationPage key={id} />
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
      <div className={cn(conversationFrame, 'pb-12')}>
        <div className="conv-orb1" />
        <div className="conv-orb2" />

        <div className={cn(conversationContent, 'gap-6')}>
          {scenario && (
            <div className="text-center">
              <h1 className={cn(conversationTitle, 'text-(--atlas-ink-soft)')}>{scenarioTitle(scenario.title)}</h1>
              <p className={cn(conversationSetting, 'text-[color-mix(in_srgb,var(--atlas-ink-soft)_50%,transparent)]')}>{scenario.setting}</p>
            </div>
          )}

          <div className={cn('conv-timer text-[52px] leading-none font-bold tracking-[-2px] tabular-nums', isUrgent && 'conv-timer-urgent')}>
            {formatTime(elapsedSeconds)}
          </div>

          <div className="flex max-h-[300px] min-h-[200px] w-full flex-col gap-3 overflow-y-auto rounded-[20px] border border-primary/10 bg-white/72 p-5 shadow-[0_2px_24px_color-mix(in_srgb,var(--atlas-petrol)_6%,transparent)] backdrop-blur-[22px]">
            {transcript.length === 0 ? (
              <div className="flex h-full min-h-40 items-center justify-center text-[13.5px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_40%,transparent)]">
                {status === 'idle' ? 'Press Start to begin your conversation' : 'Connecting…'}
              </div>
            ) : (
              transcript.map((msg, i) => (
                <div key={i} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div className={cn(
                    'max-w-[80%] rounded-2xl px-4 py-2.5 text-[14px] leading-[1.5]',
                    msg.role === 'user'
                      ? 'rounded-br-[4px] bg-linear-[135deg,var(--atlas-petrol),var(--atlas-petrol-light)] text-white'
                      : 'rounded-bl-[4px] border border-primary/12 bg-white/90 text-(--atlas-ink-soft)',
                  )}>
                    {msg.content}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className={conversationControls}>
            {status === 'idle' && (
              <button className={demoButton} onClick={startSession}>
                Start Conversation
              </button>
            )}
            {status === 'connecting' && (
              <button className={demoButton} disabled>Connecting…</button>
            )}
            {status === 'active' && (
              <>
                <button
                  className={cn(demoButton, !isMicActive && 'conv-btn-secondary')}
                  onClick={() => setMicActive(!isMicActive)}
                >
                  <span className="conv-mic-dot" />
                  {isMicActive ? 'Mute' : 'Unmute'}
                </button>
                <button className={cn(demoButton, 'conv-btn-end')} onClick={endSession}>
                  End Session
                </button>
              </>
            )}
            {status === 'ending' && (
              <button className={demoButton} disabled>Saving…</button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
