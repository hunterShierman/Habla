export interface Profile {
  id: string
  username: string | null
  total_xp: number
  level: number
  conversations_used: number
  cefr_level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
  dialect_preference: string | null
  coaching_mode: 'balanced' | 'gentle' | 'correction-focused'
  created_at: string
}

export interface Scenario {
  id: string
  title: string
  description: string
  setting: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  xp_reward: number
  is_active: boolean
}

export interface Session {
  id: string
  user_id: string
  scenario_id: string | null
  status: 'active' | 'completed' | 'abandoned'
  started_at: string
  ended_at: string | null
  duration_seconds: number | null
}

export interface Conversation {
  id: string
  user_id: string
  scenario_id: string
  started_at: string
  ended_at: string | null
  duration_seconds: number | null
  transcript: TranscriptMessage[]
}

export interface TranscriptMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

export interface Feedback {
  id: string
  conversation_id: string
  grammar_score: number
  fluency_score: number
  vocabulary_score: number
  overall_score: number
  corrections: Correction[]
  highlights: string[]
  phrases_to_learn: Phrase[]
  xp_awarded: number
}

export interface Correction {
  original: string
  corrected: string
  explanation: string
}

export interface Phrase {
  spanish: string
  english: string
  example: string
}

export interface Subscription {
  id: string
  user_id: string
  stripe_customer_id: string
  stripe_subscription_id: string
  status: 'active' | 'canceled' | 'past_due' | 'trialing'
  current_period_end: string
}

export const FREE_TRIAL_LIMIT = 10
export const XP_PER_LEVEL = 200
export const SESSION_DURATION_SECONDS = 300 // 5 minutes
