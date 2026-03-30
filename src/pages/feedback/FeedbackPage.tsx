import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_FEEDBACK } from '@/lib/mockData'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ButtonLink } from '@/components/ui/button-link'
import { Progress } from '@/components/ui/progress'
import type { Feedback } from '@/types'

export function FeedbackPage() {
  const { conversationId } = useParams<{ conversationId: string }>()
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!conversationId) return

    if (MOCK_MODE) {
      // Simulate a short loading delay for realism
      const t = setTimeout(() => {
        setFeedback(MOCK_FEEDBACK)
        setLoading(false)
      }, 1500)
      return () => clearTimeout(t)
    }

    const poll = setInterval(async () => {
      const { data } = await supabase
        .from('feedback')
        .select('*')
        .eq('conversation_id', conversationId)
        .single()
      if (data) {
        setFeedback(data as Feedback)
        setLoading(false)
        clearInterval(poll)
      }
    }, 2000)
    // Stop polling after 30s
    setTimeout(() => { clearInterval(poll); setLoading(false) }, 30000)
    return () => clearInterval(poll)
  }, [conversationId])

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <div className="text-lg font-medium">Analyzing your conversation...</div>
        <p className="text-sm text-muted-foreground">This takes about 10 seconds</p>
      </div>
    )
  }

  if (!feedback) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <p className="text-muted-foreground">Feedback not available yet.</p>
        <ButtonLink to="/dashboard" variant="outline">Back to dashboard</ButtonLink>
      </div>
    )
  }

  const scores = [
    { label: 'Grammar', value: feedback.grammar_score },
    { label: 'Fluency', value: feedback.fluency_score },
    { label: 'Vocabulary', value: feedback.vocabulary_score },
  ]

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* XP award */}
      <div className="rounded-xl border border-border bg-card p-6 text-center">
        <div className="text-4xl font-bold text-primary">+{feedback.xp_awarded} XP</div>
        <p className="mt-1 text-sm text-muted-foreground">Earned this session</p>
      </div>

      {/* Scores */}
      <Card>
        <CardHeader>
          <CardTitle>Session scores</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {scores.map((score) => (
            <div key={score.label}>
              <div className="flex justify-between mb-1.5 text-sm">
                <span>{score.label}</span>
                <span className="font-medium">{score.value}/100</span>
              </div>
              <Progress value={score.value} className="h-2" />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Corrections */}
      {feedback.corrections.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Corrections</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {feedback.corrections.map((c, i) => (
              <div key={i} className="rounded-lg border border-border p-3 space-y-1">
                <div className="flex gap-2 flex-wrap">
                  <Badge variant="destructive" className="text-xs">{c.original}</Badge>
                  <span className="text-muted-foreground text-xs">→</span>
                  <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">{c.corrected}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{c.explanation}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* What went well */}
      {feedback.highlights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>What went well</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1.5">
              {feedback.highlights.map((h, i) => (
                <li key={i} className="text-sm flex gap-2">
                  <span className="text-green-600">✓</span>
                  {h}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Phrases to learn */}
      {feedback.phrases_to_learn.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Phrases to practice</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {feedback.phrases_to_learn.map((p, i) => (
              <div key={i} className="rounded-lg bg-muted p-3">
                <div className="font-medium text-sm">{p.spanish}</div>
                <div className="text-xs text-muted-foreground">{p.english}</div>
                <div className="text-xs mt-1 italic text-muted-foreground">"{p.example}"</div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <ButtonLink to="/dashboard" className="w-full">Back to dashboard</ButtonLink>
    </div>
  )
}
