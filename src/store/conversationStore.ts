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
  /** @param status Current conversation lifecycle state. @returns Nothing. */
  setStatus: (status: ConversationStatus) => void
  /** @param id Persisted conversation ID, or null before a session is created. @returns Nothing. */
  setConversationId: (id: string | null) => void
  /** @param id Selected scenario ID, or null when no scenario is selected. @returns Nothing. */
  setScenarioId: (id: string | null) => void
  /** @param message Transcript message to append. @returns Nothing. */
  appendMessage: (message: TranscriptMessage) => void
  /** @param seconds Elapsed session time in seconds. @returns Nothing. */
  setElapsedSeconds: (seconds: number) => void
  /** @param active Whether the microphone is active. @returns Nothing. */
  setMicActive: (active: boolean) => void
  /** @returns Nothing; restores all conversation state to its initial values. */
  reset: () => void
}

/**
 * Zustand hook for managing the active conversation and its transcript.
 *
 * @returns The selected conversation state values and their update actions.
 */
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
