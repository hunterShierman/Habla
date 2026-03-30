import { useState } from 'react'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const features = [
  'Unlimited conversations',
  'All scenarios unlocked',
  'Detailed feedback after every session',
  'XP & level tracking',
  'Conversation history',
]

export function SubscribePage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubscribe() {
    setLoading(true)
    setError(null)

    if (MOCK_MODE) {
      // Simulate redirect delay in mock mode
      setTimeout(() => {
        setError('Stripe is not configured yet — this is a design preview.')
        setLoading(false)
      }, 800)
      return
    }

    try {
      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: { return_url: window.location.origin + '/dashboard' },
      })
      if (error) throw error
      window.location.href = data.url
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="flex justify-center py-8">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">habla Pro</CardTitle>
          <CardDescription>Unlimited Spanish practice with AI</CardDescription>
          <div className="pt-2">
            <span className="text-4xl font-bold">$15</span>
            <span className="text-muted-foreground">/month</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <ul className="space-y-2">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm">
                <span className="text-green-600">✓</span>
                {f}
              </li>
            ))}
          </ul>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" size="lg" onClick={handleSubscribe} disabled={loading}>
            {loading ? 'Redirecting...' : 'Subscribe now'}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Cancel anytime. Billed monthly via Stripe.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
