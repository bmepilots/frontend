import { useState } from 'react'
import { Formula } from './MathText'
import type { Exercise } from './types'

import { books, formulaKey, type Entry } from './retake-formula-data'
import { guides } from './retake-guides'

function Card({ item, detailed = false }: { item: Entry; detailed?: boolean }) {
  return (
    <div className="retake-equations">
      {item.equations.map((eq) => (
        <Formula key={eq} tex={eq} display />
      ))}
      {!detailed && <p>{item.units}</p>}
    </div>
  )
}

export function TaskFormula({
  task,
  hu,
  review = false,
}: {
  task: Exercise
  hu: boolean
  review?: boolean
}) {
  const key = formulaKey(task)
  const item = books[hu ? 'hu' : 'en'][key]
  if (!item || task.fields[0]?.kind !== 'numeric') return null
  const guide = guides[key]
  const content = guide ? (
    <>
      <h4>{hu ? 'Miért ez a képlet?' : 'Why this formula works'}</h4>
      <p>{hu ? guide.hu : guide.en}</p>
      <Card item={item} detailed />
      <table className="retake-symbols">
        <caption>{hu ? 'Jelölések és mértékegységek' : 'Symbols and units'}</caption>
        <thead>
          <tr>
            <th scope="col">{hu ? 'Jel' : 'Symbol'}</th>
            <th scope="col">{hu ? 'Jelentés' : 'Meaning'}</th>
            <th scope="col">{hu ? 'Egység' : 'Unit'}</th>
          </tr>
        </thead>
        <tbody>
          {guide.symbols.map(([symbol, unit, en, magyar]) => (
            <tr key={symbol}>
              <th scope="row">
                <Formula tex={symbol} />
              </th>
              <td>{hu ? magyar : en}</td>
              <td>
                {hu
                  ? unit.replace('day', 'nap').replace('yr', 'év').replace('vol %', 'térf. %')
                  : unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {guide.symbols.some(([, unit]) => unit === '1') && (
        <small>
          {hu
            ? 'Az 1 dimenzió nélküli mennyiséget jelöl.'
            : 'A unit of 1 means the quantity is dimensionless.'}
        </small>
      )}
    </>
  ) : (
    <Card item={item} />
  )
  if (review) return <section className="retake-formula">{content}</section>
  return (
    <details className="retake-formula" key={task.id}>
      <summary>
        {hu ? 'Képlet és mértékegységek' : 'Formula and units'} · {item.title}
      </summary>
      {content}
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
