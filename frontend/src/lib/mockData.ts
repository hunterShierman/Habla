import type { Profile, Scenario, Feedback, Conversation, SavedPhrase } from '@/types'

export const MOCK_PROFILE: Profile = {
  id: 'mock-user-id',
  username: 'demo_user',
  total_xp: 450,
  level: 3,
  conversations_used: 5,
  cefr_level: 'A1',
  dialect_preference: null,
  coaching_mode: 'balanced',
  created_at: new Date().toISOString(),
}

export const MOCK_SCENARIOS: Scenario[] = [
  {
    id: 'scenario-1',
    title: 'Ordering at a Restaurant',
    description: 'Practice ordering food and drinks at a Spanish restaurant.',
    setting: 'You walk into a busy restaurant in Madrid. A waiter approaches your table.',
    difficulty: 'beginner',
    xp_reward: 80,
    is_active: true,
  },
  {
    id: 'scenario-2',
    title: 'Meeting Someone at a Party',
    description: 'Introduce yourself and make small talk at a social event.',
    setting: 'You arrive at a house party in Barcelona. Someone walks over to say hello.',
    difficulty: 'beginner',
    xp_reward: 80,
    is_active: true,
  },
  {
    id: 'scenario-3',
    title: 'Asking for Directions',
    description: 'Navigate an unfamiliar city by asking locals for help.',
    setting: 'You are lost in Seville and need to find the nearest metro station.',
    difficulty: 'beginner',
    xp_reward: 80,
    is_active: true,
  },
  {
    id: 'scenario-4',
    title: 'Shopping at a Market',
    description: 'Browse stalls, ask about prices, and make purchases.',
    setting: 'You are at a busy market in Valencia looking for fresh produce.',
    difficulty: 'intermediate',
    xp_reward: 100,
    is_active: true,
  },
  {
    id: 'scenario-5',
    title: 'Small Talk with a Coworker',
    description: 'Chat casually with a Spanish-speaking colleague.',
    setting: 'You run into a coworker from Spain in the office kitchen.',
    difficulty: 'intermediate',
    xp_reward: 100,
    is_active: true,
  },
]

export const MOCK_FEEDBACK: Feedback = {
  id: 'mock-feedback-id',
  conversation_id: 'mock-conversation-id',
  grammar_score: 72,
  fluency_score: 65,
  vocabulary_score: 80,
  overall_score: 72,
  corrections: [
    {
      original: 'Yo quiero el menú',
      corrected: 'Me gustaría ver la carta',
      explanation: '"La carta" is the more natural word for menu in Spain. "Me gustaría" is more polite than "quiero" in a restaurant setting.',
    },
    {
      original: 'Tengo hambre mucho',
      corrected: 'Tengo mucha hambre',
      explanation: 'In Spanish, the adverb "mucho" must agree with the noun it modifies. "Hambre" is feminine, so it becomes "mucha hambre".',
    },
  ],
  highlights: [
    'Good use of "por favor" and "gracias" throughout',
    'Correctly used subjunctive mood in one sentence',
    'Natural-sounding pronunciation on most vowel sounds',
  ],
  phrases_to_learn: [
    {
      spanish: '¿Me puede traer la cuenta?',
      english: 'Can you bring me the bill?',
      example: '¡Estuvo delicioso! ¿Me puede traer la cuenta, por favor?',
    },
    {
      spanish: 'Estoy a dieta',
      english: 'I\'m on a diet',
      example: 'No, gracias, estoy a dieta hoy.',
    },
  ],
  xp_awarded: 85,
}

export const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: 'mock-conversation-id',
    user_id: 'mock-user-id',
    scenario_id: 'scenario-1',
    started_at: new Date(Date.now() - 86400000).toISOString(),
    ended_at: new Date(Date.now() - 86400000 + 300000).toISOString(),
    duration_seconds: 300,
    transcript: [],
  },
  {
    id: 'conv-2',
    user_id: 'mock-user-id',
    scenario_id: 'scenario-2',
    started_at: new Date(Date.now() - 172800000).toISOString(),
    ended_at: new Date(Date.now() - 172800000 + 240000).toISOString(),
    duration_seconds: 240,
    transcript: [],
  },
  {
    id: 'conv-3',
    user_id: 'mock-user-id',
    scenario_id: 'scenario-3',
    started_at: new Date(Date.now() - 259200000).toISOString(),
    ended_at: new Date(Date.now() - 259200000 + 180000).toISOString(),
    duration_seconds: 180,
    transcript: [],
  },
]

export const MOCK_SAVED_PHRASES: SavedPhrase[] = [
  {
    id: 'phrase-1',
    user_id: 'mock-user-id',
    session_id: 'mock-conversation-id',
    spanish: '¿Me puede traer la carta, por favor?',
    english: 'Could you bring me the menu, please?',
    example: 'Buenas tardes, ¿me puede traer la carta, por favor?',
    created_at: new Date(Date.now() - 86000000).toISOString(),
  },
  {
    id: 'phrase-2',
    user_id: 'mock-user-id',
    session_id: 'mock-conversation-id',
    spanish: '¿Qué me recomienda de aquí?',
    english: 'What do you recommend from here?',
    example: 'Es mi primera vez aquí. ¿Qué me recomienda?',
    created_at: new Date(Date.now() - 85000000).toISOString(),
  },
  {
    id: 'phrase-3',
    user_id: 'mock-user-id',
    session_id: 'conv-2',
    spanish: 'Encantado de conocerte',
    english: 'Nice to meet you',
    example: 'Hola, soy Alex. ¡Encantado de conocerte!',
    created_at: new Date(Date.now() - 172000000).toISOString(),
  },
]
