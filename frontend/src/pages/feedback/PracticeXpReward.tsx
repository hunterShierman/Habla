import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { getPracticeLevel } from '@/lib/practiceLevel'
import './PracticeXpReward.css'

const FILL_MS = 650
const LEVEL_UP_HOLD_MS = 850
const CARRYOVER_MS = 320
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const CONFETTI = [
  [12, 57], [38, 69], [65, 60], [92, 72], [122, 59], [150, 68], [179, 57],
  [205, 70], [230, 58], [255, 71], [279, 59], [307, 70], [332, 57], [351, 68],
]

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
  const celebrating = leveledUp && elapsed >= FILL_MS && !reachedNewLevel
  const target = leveledUp ? before.threshold : after.progress
  const progress = reachedNewLevel
    ? after.progress * fill(elapsed - FILL_MS - LEVEL_UP_HOLD_MS, CARRYOVER_MS)
    : before.progress + (target - before.progress) * fill(elapsed, FILL_MS)
  const threshold = reachedNewLevel ? after.threshold : before.threshold
  const level = celebrating || reachedNewLevel ? after.level : before.level
  const heading = celebrating || reachedNewLevel ? 'Level up!' : 'Practice XP'

  return <section className="practice-xp-reward rounded-[18px] border border-(--xp-track) bg-(--xp-surface) px-[clamp(16px,4vw,32px)] py-4 text-(--xp-accent)" data-celebrating={celebrating}>
    <p className="sr-only" role="status">
      {leveledUp ? `Level up! You reached Level ${after.level}.` : `Level ${after.level}.`}
      {' '}{award} XP earned. {after.progress} of {after.threshold} XP toward Level {after.level + 1}.
    </p>
    <div className="flex items-center gap-[clamp(14px,4vw,28px)]" aria-hidden="true">
      <div className="practice-xp-ring relative isolate grid aspect-square w-[clamp(84px,16vw,112px)] shrink-0 place-items-center rounded-full tabular-nums" style={{
        '--xp-progress': `${100 * progress / threshold}%`,
        '--xp-celebration-duration': `${LEVEL_UP_HOLD_MS}ms`,
      } as CSSProperties}>
        <strong className="practice-xp-award">+{award} XP</strong>
        {celebrating && <div className="practice-xp-celebration">
          <div className="practice-xp-celebration-ring" />
          <div className="practice-xp-wave" />
          <div className="practice-xp-wave" />
          <strong className="practice-xp-unlocked">Level {after.level}</strong>
          {CONFETTI.map(([angle, distance]) => (
            <span key={angle} className="practice-xp-confetti" style={{
              '--xp-angle': `${angle}deg`,
              '--xp-distance': `${distance}px`,
            } as CSSProperties} />
          ))}
        </div>}
      </div>
      <div className="practice-xp-details">
        <h2>{heading}</h2>
        <strong className="block text-[1.55rem] leading-[1.25]">Level {level}</strong>
        <p className="text-[.85rem] tabular-nums">{Math.floor(progress)} / {threshold} XP</p>
      </div>
    </div>
  </section>
}
