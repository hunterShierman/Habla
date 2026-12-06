import { recapPanel } from './recapStyles'
import rubric from '../../../../backend/system-prompts/rubric.md?raw'
import { dimensionLabels } from '@/lib/feedback'
import type { SessionFeedback } from '@/lib/feedback'

// Read the same rating anchors used by the backend coach to keep the display aligned.
const rows = rubric.split('\n').filter(line => line.startsWith('| '))
const columns = Object.entries(dimensionLabels).map(([key, label]) => {
  const cells = rows.find(line => line.toLowerCase().startsWith(`| ${label.toLowerCase()} |`))
    ?.split('|').slice(1, -1).map(cell => cell.trim())
  if (!cells || cells.length !== 7) throw new Error(`Missing rubric anchors for ${label}`)
  return { key: key as keyof typeof dimensionLabels, label, weight: cells[1], anchors: cells.slice(2) }
})

/** Show the shared grading anchors and the learner's selected rating for each skill. */
export function ScoringRubric({ feedback }: { feedback: SessionFeedback }) {
  const missing = columns.filter(column => feedback.dimensions[column.key].rating === null)
  return <section className={`${recapPanel} recap-rubric min-w-0`} aria-labelledby="recap-rubric-heading">
    <h2 id="recap-rubric-heading">Scoring Rubric</h2>
    <p className="mb-4 text-[.875rem]">Highlighted cells show your rating for each skill at {feedback.assessment_cefr_level}. Scroll across to explore all five rating levels.</p>
    <div className="overflow-x-auto rounded-xl border border-(--atlas-paper-edge) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--atlas-petrol)" tabIndex={0} role="region" aria-label="Scoring rubric table">
      <table>
        <caption className="sr-only">Rubric version {feedback.rubric_version}. Ratings range from zero to four. Your ratings are labeled and highlighted.</caption>
        <thead><tr><th scope="col">Skill</th>{[0, 1, 2, 3, 4].map(level => <th scope="col" key={level}>{level} / 4</th>)}</tr></thead>
        <tbody>{columns.map(column => <tr key={column.key}>
          <th scope="row">{column.label}<span>{column.weight} of overall score</span></th>
          {[0, 1, 2, 3, 4].map(level => {
            const selected = feedback.dimensions[column.key].rating === level
            return <td key={level} className={selected ? 'recap-rubric-selected' : undefined}>
              {selected && <strong className="mb-1.5 block text-(--atlas-petrol)">Your rating</strong>}
              <p>{column.anchors[level]}.</p>
            </td>
          })}
        </tr>)}</tbody>
      </table>
    </div>
    {missing.length > 0 && <p className="mt-3 text-[.875rem]">Not enough evidence to rate {missing.map(column => column.label.toLowerCase()).join(', ')}. These rows have no highlighted cell.</p>}
  </section>
}
