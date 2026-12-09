import type { LiveScenario } from '@/lib/liveSessions'

export function localDayNumber(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
}

function scenarioRank(key: string) {
  let hash = 2166136261
  for (let index = 0; index < key.length; index++) {
    hash = Math.imul(hash ^ key.charCodeAt(index), 16777619)
  }
  return Math.imul(hash ^ (hash >>> 16), 0x45d9f3b) >>> 0
}

export function pickDailyScenario(scenarios: LiveScenario[], day: number, profileId: string) {
  const count = scenarios.length
  if (count <= 1) return scenarios[0]

  function shuffledRound(round: number) {
    return scenarios
      .map(scenario => ({ scenario, rank: scenarioRank(`${profileId}:${round}:${scenario.id}`) }))
      .sort((a, b) => a.rank - b.rank || a.scenario.id.localeCompare(b.scenario.id))
      .map(({ scenario }) => scenario)
  }

  const round = Math.floor(day / count)
  const position = day - round * count
  if (count === 2) return shuffledRound(0)[position]

  const ordered = shuffledRound(round)
  // Swap the first two if needed so adjacent rounds never repeat a scenario.
  // The last entry stays in place, so the next round can use it for the same check.
  if (position < 2 && ordered[0].id === shuffledRound(round - 1)[count - 1].id) {
    return ordered[1 - position]
  }
  return ordered[position]
}
