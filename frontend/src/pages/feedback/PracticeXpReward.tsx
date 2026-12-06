import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { getPracticeLevel } from '@/lib/practiceLevel'
import './PracticeXpReward.css'

const FILL_MS = 650
const LEVEL_UP_HOLD_MS = 420
const CARRYOVER_MS = 320
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function fill(elapsed: number, duration: number) {
  return 1 - (1 - Math.min(elapsed / duration, 1)) ** 3
}

export function PracticeXpReward({ award, total }: { award: number; total: number }) {
  const before = getPracticeLevel(total - award)
  const after = getPracticeLevel(total)
  const leveledUp = after.level > before.level
  const duration = FILL_MS + (leveledUp ? LEVEL_UP_HOLD_MS + CARRYOVER_MS : 0)
  const [elapsed, setElapsed] = useState(() =>
    window.matchMedia(REDUCED_MOTION).matches ? duration : 0,
  )

  useEffect(() => {
    const preference = window.matchMedia(REDUCED_MOTION)
    let frame = 0
    let started: number | undefined

    function tick(now: number) {
      started ??= now
      const time = Math.min(now - started, duration)
      setElapsed(time)
      if (time < duration) frame = requestAnimationFrame(tick)
    }

    function stopForReducedMotion() {
      if (!preference.matches) return
      cancelAnimationFrame(frame)
      setElapsed(duration)
    }

    if (!preference.matches) frame = requestAnimationFrame(tick)
    preference.addEventListener('change', stopForReducedMotion)
    return () => {
      cancelAnimationFrame(frame)
      preference.removeEventListener('change', stopForReducedMotion)
    }
  }, [duration])

  const reachedNewLevel = leveledUp && elapsed >= FILL_MS + LEVEL_UP_HOLD_MS
  const celebrating = leveledUp && elapsed >= FILL_MS
  const target = leveledUp ? before.threshold : after.progress
  const progress = reachedNewLevel
    ? after.progress * fill(elapsed - FILL_MS - LEVEL_UP_HOLD_MS, CARRYOVER_MS)
    : before.progress + (target - before.progress) * fill(elapsed, FILL_MS)
  const threshold = reachedNewLevel ? after.threshold : before.threshold
  const level = reachedNewLevel ? after.level : before.level
  const heading = celebrating ? 'Level up!' : 'Practice XP'

  return <section className="practice-xp-reward" data-level-up={celebrating}>
    <p className="sr-only" role="status">
      {leveledUp ? `Level up! You reached Level ${after.level}.` : `Level ${after.level}.`}
      {' '}{award} XP earned. {after.progress} of {after.threshold} XP toward Level {after.level + 1}.
    </p>
    <div className="practice-xp-visual" aria-hidden="true">
      <div className="practice-xp-ring" style={{
        '--xp-progress': `${100 * progress / threshold}%`,
        '--xp-pulse-duration': `${LEVEL_UP_HOLD_MS}ms`,
      } as CSSProperties}>
        <strong>+{award} XP</strong>
      </div>
      <div className="practice-xp-details">
        <h2>{heading}</h2>
        <strong>Level {level}</strong>
        <p>{Math.floor(progress)} / {threshold} XP</p>
      </div>
    </div>
  </section>
}
