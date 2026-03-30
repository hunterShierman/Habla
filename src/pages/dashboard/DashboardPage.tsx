import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
// Link is used in the upsell banner inline anchor
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_SCENARIOS } from '@/lib/mockData'
import { useAuthStore } from '@/store/authStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ButtonLink } from '@/components/ui/button-link'
import type { Scenario } from '@/types'
import { FREE_TRIAL_LIMIT, XP_PER_LEVEL } from '@/types'

export function DashboardPage() {
  const { profile } = useAuthStore()
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (MOCK_MODE) {
      setScenarios(MOCK_SCENARIOS)
      setLoading(false)
      return
    }
    supabase
      .from('scenarios')
      .select('*')
      .eq('is_active', true)
      .order('difficulty')
      .then(({ data }) => {
        setScenarios((data as Scenario[]) ?? [])
        setLoading(false)
      })
  }, [])

  if (!profile) return null

  const xpInCurrentLevel = profile.total_xp % XP_PER_LEVEL
  const xpProgress = (xpInCurrentLevel / XP_PER_LEVEL) * 100
  const conversationsLeft = Math.max(0, FREE_TRIAL_LIMIT - profile.conversations_used)
  const isOnFreeTrial = conversationsLeft > 0

  const difficultyColors: Record<string, string> = {
    beginner: 'bg-green-100 text-green-800',
    intermediate: 'bg-yellow-100 text-yellow-800',
    advanced: 'bg-red-100 text-red-800',
  }

  return (
    <div className="space-y-8">
      {/* Stats bar */}
      <div className="flex flex-wrap items-center gap-6 rounded-xl border border-border bg-card p-5">
        <div className="flex-1 min-w-[160px]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium">Level {profile.level}</span>
            <span className="text-xs text-muted-foreground">
              {xpInCurrentLevel} / {XP_PER_LEVEL} XP
            </span>
          </div>
          <Progress value={xpProgress} className="h-2" />
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold">{profile.total_xp}</div>
          <div className="text-xs text-muted-foreground">Total XP</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold">{profile.conversations_used}</div>
          <div className="text-xs text-muted-foreground">Sessions</div>
        </div>
        {isOnFreeTrial && (
          <div className="ml-auto text-right">
            <div className="text-sm font-medium">{conversationsLeft} free left</div>
            <Link to="/subscribe" className="text-xs text-muted-foreground underline underline-offset-4">
              Upgrade for unlimited
            </Link>
          </div>
        )}
      </div>

      {/* Upsell when near limit */}
      {profile.conversations_used >= FREE_TRIAL_LIMIT - 3 && isOnFreeTrial && (
        <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-900">
          <strong>You're almost out of free conversations.</strong>{' '}
          <Link to="/subscribe" className="underline underline-offset-4">
            Subscribe for $15/month
          </Link>{' '}
          to keep practicing without limits.
        </div>
      )}

      {/* Locked out */}
      {!isOnFreeTrial && (
        <div className="rounded-xl border border-border bg-muted p-6 text-center">
          <h3 className="font-semibold mb-1">Free trial complete</h3>
          <p className="text-sm text-muted-foreground mb-4">
            You've used all 10 free conversations. Subscribe to keep practicing.
          </p>
          <ButtonLink to="/subscribe">Subscribe — $15/month</ButtonLink>
        </div>
      )}

      {/* Scenarios */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Choose a scenario</h2>
        {loading ? (
          <div className="text-sm text-muted-foreground">Loading scenarios...</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {scenarios.map((scenario) => (
              <Card
                key={scenario.id}
                className={`transition-shadow hover:shadow-md ${!isOnFreeTrial ? 'opacity-50 pointer-events-none' : ''}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base leading-snug">{scenario.title}</CardTitle>
                    <Badge
                      variant="secondary"
                      className={`shrink-0 text-xs ${difficultyColors[scenario.difficulty] ?? ''}`}
                    >
                      {scenario.difficulty}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">{scenario.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">+{scenario.xp_reward} XP</span>
                    <ButtonLink size="sm" to={`/scenarios/${scenario.id}`}>Start</ButtonLink>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
