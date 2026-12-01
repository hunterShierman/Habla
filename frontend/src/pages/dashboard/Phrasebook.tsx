import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { MOCK_SAVED_PHRASES } from '@/lib/mockData'
import './Phrasebook.css'

export function Phrasebook() {
  const [page, setPage] = useState(0)
  const phrase = MOCK_SAVED_PHRASES[page]
  const lastPage = MOCK_SAVED_PHRASES.length - 1

  return (
    <section className="dash-phrasebook" aria-labelledby="phrasebook-heading">
      <div className="dash-panel-heading">
        <h2 id="phrasebook-heading">Phrasebook</h2>
        <span>Sample phrases</span>
      </div>
      <div className="phrasebook-notebook">
        <div className="phrasebook-entry" aria-live="polite">
          <p className="phrasebook-spanish" lang="es">{phrase.spanish}</p>
          <p className="phrasebook-translation">{phrase.english}</p>
          <p className="phrasebook-example" lang="es">{phrase.example}</p>
        </div>
        <div className="phrasebook-pagination">
          <span>Phrase {page + 1} of {lastPage + 1}</span>
          <div className="phrasebook-controls">
            <button type="button" aria-label="Previous phrase" disabled={page === 0} onClick={() => setPage(page - 1)}>
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Next phrase" disabled={page === lastPage} onClick={() => setPage(page + 1)}>
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
