import { XpRewardView } from './SessionRecap'

export function PracticeXpPreview() {
  return <XpRewardView
    session={{
      status: 'completed',
      scenario_title: 'Can We Move the Lesson?',
      xp_earned: 40,
      xp_score_bonus: 10,
      xp_total_after: 830,
    }}
    feedbackPath="/sessions/preview"
    practicePath="/scenarios/preview"
    playXpReward
  />
}
