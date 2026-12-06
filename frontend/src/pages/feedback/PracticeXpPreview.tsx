import { recapActions, recapHeader, recapLayout } from './recapStyles'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { PracticeXpReward } from './PracticeXpReward'

export function PracticeXpPreview() {
  const [preview, setPreview] = useState<{ run: number; total: number }>()

  function replay(total: number) {
    setPreview(previous => ({ run: (previous?.run ?? 0) + 1, total }))
  }

  return <div className={recapLayout}>
    <header className={recapHeader}>
      <h1>Practice XP preview</h1>
    </header>
    <div className={recapActions} role="group" aria-label="Animation controls">
      <Button type="button" onClick={() => replay(50)}>Play XP animation</Button>
      <Button type="button" variant="outline" onClick={() => replay(100)}>Play level-up animation</Button>
    </div>
    {preview && <PracticeXpReward key={preview.run} award={50} total={preview.total} />}
  </div>
}
