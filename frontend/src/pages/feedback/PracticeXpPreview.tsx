import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { XpRewardView } from './SessionRecap'

const SCORE_DELAY_MS = 2_000

export function PracticeXpPreview() {
  const [levelUp, setLevelUp] = useState(true)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setLoading(false), SCORE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [loading])

  return <>
    <div className="mx-auto mb-6 flex max-w-[720px] flex-wrap gap-3" role="group" aria-label="XP preview controls">
      <Button variant="outline" disabled={loading} onClick={() => setLevelUp(value => !value)}>
        {levelUp ? 'Preview regular progress' : 'Preview level-up'}
      </Button>
      <Button variant="outline" disabled={loading} onClick={() => setLoading(true)}>
        Simulate score loading
      </Button>
    </div>
    <XpRewardView
      key={levelUp ? 'level-up' : 'regular-progress'}
      session={{
        status: 'completed',
        scenario_title: 'Can We Move the Lesson?',
        xp_earned: 40,
        xp_score_bonus: 10,
        xp_total_after: levelUp ? 830 : 720,
      }}
      feedbackPath="/sessions/preview"
      practicePath="/scenarios/preview"
      generating={loading}
      playXpReward
    />
  </>
}
