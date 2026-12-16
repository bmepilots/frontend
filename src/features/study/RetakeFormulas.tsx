import { useState } from 'react'
import { Formula } from './MathText'
import type { Exercise } from './types'

import { books, formulaKey, type Entry } from './retake-formula-data'

function Card({ item }: { item: Entry }) {
  return (
    <div className="retake-equations">
      {item.equations.map((eq) => (
        <Formula key={eq} tex={eq} display />
      ))}
      <p>{item.units}</p>
    </div>
  )
}

export function TaskFormula({ task, hu }: { task: Exercise; hu: boolean }) {
  const item = books[hu ? 'hu' : 'en'][formulaKey(task)]
  if (!item || task.fields[0]?.kind !== 'numeric') return null
  return (
    <details className="retake-formula" key={task.id}>
      <summary>
        {hu ? 'Képlet és mértékegységek' : 'Formula and units'} · {item.title}
      </summary>
      <Card item={item} />
    </details>
  )
}

export function FormulaSheet({
  tasks,
  hu,
  start,
}: {
  tasks: Exercise[]
  hu: boolean
  start: (task: Exercise) => void
}) {
  const [query, setQuery] = useState('')
  const entries = Object.entries(books[hu ? 'hu' : 'en'])
    .map(([key, item]) => ({
      key,
      item,
      examples: tasks.filter((e) => formulaKey(e) === key),
    }))
    .filter(
      ({ key, examples }) =>
        examples.length &&
        [
          books.en[key].title,
          books.hu[key].title,
          ...examples.flatMap((e) => [e.title, e.hu?.title]),
        ]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
  return (
    <section className="retake-reference">
      <h2>{hu ? 'Képletgyűjtemény' : 'Formula sheet'}</h2>
      <label>
        {hu ? 'Keresés cím vagy feladat alapján' : 'Search by topic or exercise'}
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      {!entries.length && (
        <p role="status">
          {hu ? 'Nincs találat. Próbálj rövidebb kifejezést.' : 'No matches. Try a shorter search.'}
        </p>
      )}
      <div className="retake-equation-grid">
        {entries.map(({ key, item, examples }) => (
          <article key={key}>
            <h3>{item.title}</h3>
            <Card item={item} />
            <details>
              <summary>
                {hu ? 'Kapcsolódó feladatok' : 'Related exercises'} ({examples.length})
              </summary>
              {examples.map((e) => (
                <button type="button" key={e.id} onClick={() => start(e)}>
                  {hu ? (e.hu?.title ?? e.title) : e.title} ·{' '}
                  {e.fields.reduce((sum, f) => sum + (f.points ?? 1), 0)} {hu ? 'pont' : 'points'}{' '}
                  {e.source?.reference.startsWith('L') ? e.source.reference : ''}
                </button>
              ))}
            </details>
          </article>
        ))}
      </div>
    </section>
  )
}
