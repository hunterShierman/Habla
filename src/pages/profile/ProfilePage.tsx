import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_CONVERSATIONS } from '@/lib/mockData'
import { useAuthStore } from '@/store/authStore'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ButtonLink } from '@/components/ui/button-link'
import { Progress } from '@/components/ui/progress'
import type { Conversation, Subscription } from '@/types'
import { XP_PER_LEVEL } from '@/types'

export function ProfilePage() {
  const { user, profile } = useAuthStore()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [subscription, setSubscription] = useState<Subscription | null>(null)

  useEffect(() => {
    if (!user) return

    if (MOCK_MODE) {
      setConversations(MOCK_CONVERSATIONS)
      setSubscription(null) // show free trial state in mock
      return
    }

    supabase
      .from('conversations')
      .select('*')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(10)
      .then(({ data }) => setConversations((data as Conversation[]) ?? []))

    supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single()
      .then(({ data }) => setSubscription(data as Subscription | null))
  }, [user])

  if (!profile) return null

  const xpInCurrentLevel = profile.total_xp % XP_PER_LEVEL
  const xpProgress = (xpInCurrentLevel / XP_PER_LEVEL) * 100

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Profile</h1>

      {/* Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Progress</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex justify-between mb-1.5 text-sm">
              <span>Level {profile.level}</span>
              <span className="text-muted-foreground">{xpInCurrentLevel} / {XP_PER_LEVEL} XP</span>
            </div>
            <Progress value={xpProgress} className="h-2" />
          </div>
          <div className="flex gap-6 text-center">
            <div>
              <div className="text-2xl font-bold">{profile.total_xp}</div>
              <div className="text-xs text-muted-foreground">Total XP</div>
            </div>
            <div>
              <div className="text-2xl font-bold">{profile.conversations_used}</div>
              <div className="text-xs text-muted-foreground">Conversations</div>
            </div>
            <div>
              <div className="text-2xl font-bold">{profile.level}</div>
              <div className="text-xs text-muted-foreground">Level</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subscription */}
      <Card>
        <CardHeader>
          <CardTitle>Subscription</CardTitle>
        </CardHeader>
        <CardContent>
          {subscription ? (
            <div className="flex items-center justify-between">
              <div>
                <Badge className="bg-green-100 text-green-800 mb-1">Active</Badge>
                <p className="text-sm text-muted-foreground">
                  Renews {new Date(subscription.current_period_end).toLocaleDateString()}
                </p>
              </div>
              <Button variant="outline" size="sm">Manage</Button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Free trial · {Math.max(0, 10 - profile.conversations_used)} conversations remaining
              </p>
              <ButtonLink size="sm" to="/subscribe">Upgrade</ButtonLink>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent conversations */}
      <Card>
        <CardHeader>
          <CardTitle>Recent sessions</CardTitle>
        </CardHeader>
        <CardContent>
          {conversations.length === 0 ? (
            <p className="text-sm text-muted-foreground">No conversations yet.</p>
          ) : (
            <ul className="space-y-2">
              {conversations.map((c) => (
                <li key={c.id} className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0">
                  <span className="text-muted-foreground">
                    {new Date(c.started_at).toLocaleDateString()}
                  </span>
                  <span>{c.duration_seconds ? `${Math.round(c.duration_seconds / 60)}m` : '—'}</span>
                  <Link
                    to={`/feedback/${c.id}`}
                    className="text-xs underline underline-offset-4 text-muted-foreground"
                  >
                    View feedback
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
