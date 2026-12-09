import { useEffect, useState } from 'react'
import { getPracticeLevel } from '@/lib/practiceLevel'
import './PracticeXpReward.css'

const START_DELAY_MS = 500
const FILL_MS = 650
const LEVEL_UP_HOLD_MS = 1_000
const NEXT_LEVEL_HOLD_MS = 1_000
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const ROUTE = 'M56 150 C130 150, 150 52, 235 58 S335 150, 405 140 S470 70, 504 64'

function fill(elapsed: number, duration: number) {
  return 1 - (1 - Math.min(elapsed / duration, 1)) ** 3
}

export function PracticeXpReward({ award, total, scoreBonus, animate = true }: {
  award: number
  total: number
  scoreBonus?: number | null
  animate?: boolean
}) {
  const before = getPracticeLevel(total - award)
  const after = getPracticeLevel(total)
  const leveledUp = after.level > before.level
  const arrivedAt = START_DELAY_MS + FILL_MS
  const resetAt = arrivedAt + LEVEL_UP_HOLD_MS
  const carryoverAt = resetAt + NEXT_LEVEL_HOLD_MS
  const duration = leveledUp ? carryoverAt + (after.progress > 0 ? FILL_MS : 0) : arrivedAt
  const [elapsed, setElapsed] = useState(() =>
    !animate || window.matchMedia(REDUCED_MOTION).matches ? duration : 0,
  )

  useEffect(() => {
    if (!animate) return
    const preference = window.matchMedia(REDUCED_MOTION)
    let frame = 0
    let started: number | undefined

    function tick(now: number) {
      started ??= now
      const time = Math.min(now - started, duration)
      setElapsed(time)
      if (time < duration) frame = requestAnimationFrame(tick)
    }

    function finishForReducedMotion() {
      if (!preference.matches) return
      cancelAnimationFrame(frame)
      setElapsed(duration)
    }

    if (!preference.matches) frame = requestAnimationFrame(tick)
    preference.addEventListener('change', finishForReducedMotion)
    return () => {
      cancelAnimationFrame(frame)
      preference.removeEventListener('change', finishForReducedMotion)
    }
  }, [animate, duration])

  const time = animate ? elapsed : duration
  const reachedNewLevel = leveledUp && time >= arrivedAt
  const nextRoute = leveledUp && time >= resetAt
  const celebrating = reachedNewLevel && !nextRoute
  const target = leveledUp ? before.threshold : after.progress
  const routeProgress = nextRoute
    ? after.progress * fill(Math.max(0, time - carryoverAt), FILL_MS)
    : before.progress + (target - before.progress) * fill(Math.max(0, time - START_DELAY_MS), FILL_MS)
  const route = nextRoute ? after : before
  const percent = 100 * routeProgress / route.threshold
  const level = reachedNewLevel ? after.level : before.level
  const completed = Math.floor(routeProgress)

  return <section className="practice-xp-reward" data-animate={animate}>
    <p className="sr-only" role="status">
      {leveledUp ? `Level up! You reached Level ${after.level}.` : `Level ${after.level}.`}
      {' '}{award} XP earned. {after.progress} of {after.threshold} XP toward Level {after.level + 1}.
    </p>
    <div className="practice-xp-level" aria-hidden="true">
      <strong>Level {level}</strong>
      {leveledUp && <span
        className="practice-xp-congrats"
        data-visible={reachedNewLevel}
        data-animate={animate}
      >Congrats, you leveled up!</span>}
    </div>
    <svg className="practice-xp-map" viewBox="0 0 560 220" aria-hidden="true">
      <g>
        {percent > 0 && <path d={ROUTE} pathLength="100" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${percent} 100`} />}
        <rect x="463" y="78" width="82" height="26" rx="13" fill="white" />
        <text x="504" y="96" textAnchor="middle">Level {route.level + 1}</text>
        <rect x="15" y="163" width="82" height="28" rx="14" fill="white" />
        <text x="56" y="182" textAnchor="middle">Level {route.level}</text>
        <circle r="8" fill="currentColor" stroke="white" strokeWidth="3" style={{
          offsetPath: `path("${ROUTE}")`, offsetDistance: `${percent}%`,
        }} />
      </g>
      {celebrating && <g className="practice-xp-burst" transform="translate(504 45)" fill="none" stroke="currentColor">
        <circle className="practice-xp-ripple" r="20" strokeWidth="2" />
        <circle className="practice-xp-ripple practice-xp-ripple-late" r="20" strokeWidth="1.5" />
        <path className="practice-xp-rays" d="M0-24V-30M0 24V30M-24 0H-30M24 0H30M-17-17L-21-21M17 17L21 21M-17 17L-21 21M17-17L21-21" strokeWidth="2.5" strokeLinecap="round" />
      </g>}
      <g transform="translate(504 64)">
        <path d="M0 0C-4-5-10-12-10-19a10 10 0 0 1 20 0C10-12 4-5 0 0Z" fill="currentColor" stroke="white" strokeWidth="1.75" strokeLinejoin="round" />
        <circle cy="-19" r="3.5" fill="white" />
      </g>
    </svg>
    <div className="practice-xp-progress-label" aria-hidden="true">
      <strong>{route.threshold - completed} XP to level {route.level + 1}</strong>
      <span>{completed} / {route.threshold} XP</span>
    </div>
    <dl className="practice-xp-breakdown">
      {scoreBonus != null && <>
        <div><dt>Completed the conversation</dt><dd className="practice-xp-gain">+{award - scoreBonus} XP</dd></div>
        <div><dt>Score bonus</dt><dd className="practice-xp-gain">+{scoreBonus} XP</dd></div>
      </>}
      <div className="practice-xp-breakdown-total"><dt>Total</dt><dd className="practice-xp-gain">+{award} XP</dd></div>
    </dl>
  </section>
}
