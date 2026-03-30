import { create } from 'zustand'
import type { TranscriptMessage } from '@/types'

type ConversationStatus = 'idle' | 'connecting' | 'active' | 'ending' | 'ended'

interface ConversationState {
  status: ConversationStatus
  conversationId: string | null
  scenarioId: string | null
  transcript: TranscriptMessage[]
  elapsedSeconds: number
  isMicActive: boolean
  setStatus: (status: ConversationStatus) => void
  setConversationId: (id: string | null) => void
  setScenarioId: (id: string | null) => void
  appendMessage: (message: TranscriptMessage) => void
  setElapsedSeconds: (seconds: number) => void
  setMicActive: (active: boolean) => void
  reset: () => void
}

export const useConversationStore = create<ConversationState>((set) => ({
  status: 'idle',
  conversationId: null,
  scenarioId: null,
  transcript: [],
  elapsedSeconds: 0,
  isMicActive: false,
  setStatus: (status) => set({ status }),
  setConversationId: (conversationId) => set({ conversationId }),
  setScenarioId: (scenarioId) => set({ scenarioId }),
  appendMessage: (message) =>
    set((state) => ({ transcript: [...state.transcript, message] })),
  setElapsedSeconds: (elapsedSeconds) => set({ elapsedSeconds }),
  setMicActive: (isMicActive) => set({ isMicActive }),
  reset: () =>
    set({
      status: 'idle',
      conversationId: null,
      scenarioId: null,
      transcript: [],
      elapsedSeconds: 0,
      isMicActive: false,
    }),
}))
