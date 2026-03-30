import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_SCENARIOS } from '@/lib/mockData'
import { useAuthStore } from '@/store/authStore'
import { useConversationStore } from '@/store/conversationStore'
import { Button } from '@/components/ui/button'
import { SESSION_DURATION_SECONDS } from '@/types'
import type { Scenario } from '@/types'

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

  async function startSession() {
    if (!scenarioId) return
    setStatus('connecting')

    if (MOCK_MODE) {
      // Simulate connection delay, then start with a canned opening line
      setTimeout(() => {
        setConversationId('mock-conversation-id')
        setStatus('active')
        setMicActive(true)
        appendMessage({
          role: 'assistant',
          content: '¡Hola! ¿En qué te puedo ayudar hoy?',
          timestamp: new Date().toISOString(),
        })
        // Simulate the AI adding a second line after a moment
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
      // Call Edge Function to create conversation record + get ephemeral AI token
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

  async function endSession() {
    if (timerRef.current) clearInterval(timerRef.current)
    setStatus('ending')
    setMicActive(false)

    const { conversationId } = useConversationStore.getState()

    if (MOCK_MODE) {
      // Skip DB writes and go straight to mock feedback page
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

  const formatTime = (seconds: number) => {
    const remaining = SESSION_DURATION_SECONDS - seconds
    const m = Math.floor(remaining / 60).toString().padStart(2, '0')
    const s = (remaining % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  return (
    <div className="flex flex-col items-center gap-8 py-8">
      {scenario && (
        <div className="text-center">
          <h1 className="text-2xl font-bold">{scenario.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground max-w-md">{scenario.setting}</p>
        </div>
      )}

      {/* Timer */}
      <div className="text-5xl font-mono font-bold tabular-nums text-foreground">
        {formatTime(elapsedSeconds)}
      </div>

      {/* Transcript */}
      <div className="w-full max-w-xl min-h-48 rounded-xl border border-border bg-muted/30 p-4 space-y-3 overflow-y-auto max-h-72">
        {transcript.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center pt-4">
            {status === 'idle' ? 'Press Start to begin your conversation' : 'Connecting...'}
          </p>
        ) : (
          transcript.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`rounded-xl px-4 py-2 text-sm max-w-[80%] ${
                msg.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border'
              }`}>
                {msg.content}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Controls */}
      <div className="flex gap-4">
        {status === 'idle' && (
          <Button size="lg" onClick={startSession}>
            Start Conversation
          </Button>
        )}
        {status === 'connecting' && (
          <Button size="lg" disabled>Connecting...</Button>
        )}
        {status === 'active' && (
          <>
            <Button
              size="lg"
              variant={isMicActive ? 'default' : 'secondary'}
              onClick={() => setMicActive(!isMicActive)}
            >
              {isMicActive ? 'Mute' : 'Unmute'}
            </Button>
            <Button size="lg" variant="destructive" onClick={endSession}>
              End Session
            </Button>
          </>
        )}
        {status === 'ending' && (
          <Button size="lg" disabled>Saving...</Button>
        )}
      </div>
    </div>
  )
}
