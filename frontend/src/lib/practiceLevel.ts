const MAX_XP_PER_LEVEL = 400

function xpToAdvance(level: number) {
  if (level === 1) return 100
  return Math.min(MAX_XP_PER_LEVEL, 150 + 50 * Math.floor((level - 1) / 3))
}

export function getPracticeLevel(totalXp: number) {
  let level = 1
  let progress = Math.max(0, totalXp)
  let threshold = xpToAdvance(level)

  while (progress >= threshold && threshold < MAX_XP_PER_LEVEL) {
    progress -= threshold
    level += 1
    threshold = xpToAdvance(level)
  }

  if (threshold === MAX_XP_PER_LEVEL) {
    level += Math.floor(progress / threshold)
    progress %= threshold
  }

  return { level, progress, threshold }
}
