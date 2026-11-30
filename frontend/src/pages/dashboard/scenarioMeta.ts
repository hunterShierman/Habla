import type { Profile, Scenario } from '@/types'

export interface ScenarioUiCue {
  registerLabel: string
  locationCue: string
}

const SCENARIO_CUES_BY_TITLE: Record<string, ScenarioUiCue> = {
  'ordering at a restaurant': {
    registerLabel: 'Polite (usted)',
    locationCue: 'Madrid restaurant',
  },
  'meeting someone at a party': {
    registerLabel: 'Casual (tú)',
    locationCue: 'Barcelona party',
  },
  'asking for directions': {
    registerLabel: 'Polite (usted / tú)',
    locationCue: 'Seville street',
  },
  'shopping at a market': {
    registerLabel: 'Friendly (tú / usted)',
    locationCue: 'Valencia market',
  },
  'small talk with a coworker': {
    registerLabel: 'Casual (tú)',
    locationCue: 'Office kitchen',
  },
}

const FALLBACK_REGISTER_BY_DIFFICULTY: Record<Scenario['difficulty'], string> = {
  beginner: 'Everyday (tú / usted)',
  intermediate: 'Conversational',
  advanced: 'Nuanced register',
}

/**
 * Returns lightweight UI-only register and location cues for a scenario card.
 *
 * @param scenario Active scenario record.
 * @returns Display cues for register and scene context.
 */
export function getScenarioUiCue(scenario: Scenario): ScenarioUiCue {
  const known = SCENARIO_CUES_BY_TITLE[scenario.title.trim().toLowerCase()]
  if (known) return known

  return {
    registerLabel: FALLBACK_REGISTER_BY_DIFFICULTY[scenario.difficulty],
    locationCue: scenario.setting,
  }
}

/**
 * Maps a learner's CEFR level to the closest scenario difficulty tier.
 *
 * @param cefrLevel Current CEFR level from the learner profile.
 * @returns Matching scenario difficulty tier.
 */
export function getTargetDifficultyForCefr(
  cefrLevel: Profile['cefr_level'],
): Scenario['difficulty'] {
  if (cefrLevel === 'A1' || cefrLevel === 'A2') return 'beginner'
  if (cefrLevel === 'B1' || cefrLevel === 'B2') return 'intermediate'
  return 'advanced'
}

/**
 * Picks one recommended scenario aligned with the learner's CEFR level,
 * preferring scenarios they have not completed yet.
 *
 * @param scenarios Available active scenarios.
 * @param cefrLevel Learner's current CEFR level.
 * @param completedScenarioIds Set of scenario IDs the learner has already completed.
 * @returns The best matching scenario, or null if no scenarios exist.
 */
export function pickRecommendedScenario(
  scenarios: Scenario[],
  cefrLevel: Profile['cefr_level'],
  completedScenarioIds: Set<string>,
): Scenario | null {
  if (scenarios.length === 0) return null

  const targetDifficulty = getTargetDifficultyForCefr(cefrLevel)
  const levelMatches = scenarios.filter((scenario) => scenario.difficulty === targetDifficulty)
  const pool = levelMatches.length > 0 ? levelMatches : scenarios

  return pool.find((scenario) => !completedScenarioIds.has(scenario.id)) ?? pool[0]
}
