import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import { ErrorBox, Loading } from '../../shared/ui/primitives'
import { MathText, Formula } from './MathText'
import { nextReview } from './aviation-review'
import { StudyField } from './StudyField'
import { AviationDiagram, AviationSourceFigure } from './AviationDiagram'
import { attemptDate } from './progress'
import type { Attempt, Exercise, LearningModule, Progress, Result, Subject } from './types'
import './aviation.css'

export interface ReadingPageState {
  completed: boolean
  bookmarked: boolean
  note: string
  reviewStage: number
  due: string | null
}
export interface ReadingState {
  subjectId: string
  version: number
  location: string
  pages: Record<string, ReadingPageState>
}
const emptyPage: ReadingPageState = {
  completed: false,
  bookmarked: false,
  note: '',
  reviewStage: 0,
  due: null,
}
const glossary: [string, string][] = [
  [
    'Angle of attack',
    'Angle between chord and relative airflow. It differs from pitch and incidence.',
  ],
  [
    'Aspect ratio',
    'Span squared divided by wing area. Higher aspect ratio can reduce induced drag.',
  ],
  ['CAS', 'Calibrated airspeed: IAS corrected for instrument and position error.'],
  ['CG', 'Centre of gravity: mass-weighted balance point.'],
  ['CL', 'Lift coefficient in L = ½ρV²SCL. It depends on angle, shape and flow conditions.'],
  ['DALR', 'Dry adiabatic lapse rate: about 3°C per 1000 ft for an unsaturated displaced parcel.'],
  ['Density altitude', 'ISA altitude corresponding to actual air density.'],
  [
    'Dew point',
    'Temperature reached by cooling at constant pressure and unchanged moisture until saturation.',
  ],
  ['ELR', 'Environmental lapse rate: observed temperature change with height at a place and time.'],
  [
    'Geostrophic wind',
    'Ideal steady flow balancing pressure-gradient and Coriolis effects, parallel to straight isobars.',
  ],
  ['IAS', 'Indicated airspeed: the instrument reading before calibration corrections.'],
  ['ISA', 'International Standard Atmosphere: a reference, not a forecast.'],
  ['LCL', 'Lifting condensation level: where an ascending parcel first reaches saturation.'],
  [
    'Load factor',
    'Lift divided by weight; n = 1/cos(bank) only for the ideal coordinated level turn.',
  ],
  [
    'Pressure altitude',
    'Altitude in the standard pressure profile corresponding to measured pressure.',
  ],
  ['QFE', 'Pressure reference that gives approximately zero at its reference elevation.'],
  [
    'QFF',
    'Station pressure reduced to mean sea level with actual/estimated temperature for weather charts.',
  ],
  ['QNH', 'Pressure setting that reproduces aerodrome elevation at its reference point.'],
  [
    'SALR',
    'Saturated adiabatic lapse rate: variable; condensation offsets some expansion cooling.',
  ],
  [
    'Static margin',
    'Distance of CG ahead of neutral point, expressed as a fraction of mean aerodynamic chord.',
  ],
  ['TAS', 'True airspeed: aircraft speed relative to the surrounding air.'],
  [
    'Va',
    'Manoeuvring speed under specified weight/configuration; not universal protection from all inputs or gusts.',
  ],
  ['Vx / Vy', 'Best climb angle speed / best climb rate speed for the stated conditions.'],
]

export function AviationStudy({ subject }: { subject: Subject }) {
  const [tab, setTab] = useState<'book' | 'exam'>('book')
  const [practice, setPractice] = useState<string | null>(null)
  return (
    <section className="av-study">
      <header className="av-header">
        <p className="av-eyebrow">THE READING ROOM</p>
        <h1>{subject.title}</h1>
        <p>A visual textbook and the original source exercises.</p>
        <nav aria-label="Preparation mode">
          <button aria-pressed={tab === 'book'} onClick={() => setTab('book')}>
            Textbook
          </button>
          <button
            aria-pressed={tab === 'exam'}
            onClick={() => {
              if (tab === 'exam') return
              setPractice(null)
              setTab('exam')
            }}
          >
            Exam preparation
          </button>
        </nav>
      </header>
      <div hidden={tab !== 'book'}>
        <AviationBook
          subject={subject}
          onPractice={(id) => {
            setPractice(id)
            setTab('exam')
          }}
        />
      </div>
      <div hidden={tab !== 'exam'}>
        <AviationExam key={practice ?? 'library'} subject={subject} initialId={practice} />
      </div>
    </section>
  )
}

function AviationBook({
  subject,
  onPractice,
}: {
  subject: Subject
  onPractice: (id: string) => void
}) {
  const state = useQuery({
    queryKey: ['study', 'reading', subject.id],
    queryFn: () => api<ReadingState>(`/study/reading?subjectId=${subject.id}`),
  })
  const [reload, setReload] = useState(0)
  if (state.isPending) return <Loading />
  if (!state.data) return <ErrorBox error={state.error} />
  return (
    <BookReader
      key={reload}
      subject={subject}
      initial={state.data}
      onPractice={onPractice}
      onReload={async () => {
        const refreshed = await state.refetch()
        if (refreshed.isSuccess) setReload((n) => n + 1)
      }}
    />
  )
}

function BookReader({
  subject,
  initial,
  onPractice,
  onReload,
}: {
  subject: Subject
  initial: ReadingState
  onPractice: (id: string) => void
  onReload: () => Promise<void>
}) {
  const client = useQueryClient()
  const pages = (subject.modules ?? []).flatMap((module) =>
    module.sections.map((section, i) => ({ module, section, id: `${module.id}/${i}` })),
  )
  const [state, setState] = useState(initial)
  const [note, setNote] = useState(initial.pages[initial.location]?.note ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [panel, setPanel] = useState('')
  const [search, setSearch] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const index = Math.max(
    0,
    pages.findIndex((p) => p.id === state.location),
  )
  const current = pages[index]
  const personal = state.pages[current.id] ?? emptyPage
  const dirty = note !== personal.note
  const today = new Date().toISOString().slice(0, 10)
  const due = pages.filter((p) => state.pages[p.id]?.due && state.pages[p.id].due! <= today)
  const save = async (location: string, patch: Partial<ReadingPageState> = {}) => {
    if (busy) return
    setBusy(true)
    setError(null)
    const body = {
      ...state,
      location,
      pages: { ...state.pages, [current.id]: { ...personal, note, ...patch } },
    }
    try {
      const result = await api<ReadingState>('/study/reading', { method: 'PUT', body })
      setState(result)
      setNote(result.pages[location]?.note ?? '')
      client.setQueryData(['study', 'reading', subject.id], result)
    } catch (e) {
      setError(e)
    } finally {
      setBusy(false)
    }
  }
  const go = (i: number) => {
    if (i >= 0 && i < pages.length) void save(pages[i].id)
  }
  useEffect(() => {
    heading.current?.focus()
  }, [current.id])
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  const understood = (yes: boolean) =>
    void save(current.id, { completed: yes, ...nextReview(personal.reviewStage, yes) })
  const matching = pages.filter((p) =>
    (p.module.title + ' ' + p.section.title + ' ' + p.section.paragraphs.join(' '))
      .toLowerCase()
      .includes(search.toLowerCase()),
  )
  return (
    <div
      className="av-reader"
      onKeyDown={(e) => {
        if (
          e.altKey &&
          (e.key === 'ArrowRight' || e.key === 'ArrowLeft') &&
          !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)
        ) {
          e.preventDefault()
          go(index + (e.key === 'ArrowRight' ? 1 : -1))
        }
      }}
    >
      <div className="av-tools">
        <button
          aria-expanded={panel === 'contents'}
          onClick={() => setPanel(panel === 'contents' ? '' : 'contents')}
        >
          Contents & search
        </button>
        <button
          aria-expanded={panel === 'glossary'}
          onClick={() => setPanel(panel === 'glossary' ? '' : 'glossary')}
        >
          Glossary
        </button>
        <button
          aria-expanded={panel === 'bookmarks'}
          onClick={() => setPanel(panel === 'bookmarks' ? '' : 'bookmarks')}
        >
          Bookmarks
        </button>
        <button
          aria-expanded={panel === 'review'}
          onClick={() => setPanel(panel === 'review' ? '' : 'review')}
        >
          Review ({due.length} due)
        </button>
        <span>
          {Object.values(state.pages).filter((p) => p.completed).length}/{pages.length} pages
          understood
        </span>
      </div>
      {panel && (
        <aside className="av-panel" aria-label={panel}>
          <button className="av-close" onClick={() => setPanel('')}>
            Close panel
          </button>
          {panel === 'contents' && (
            <>
              <label>
                Search textbook
                <input value={search} onChange={(e) => setSearch(e.target.value)} />
              </label>
              <ol>
                {matching.map((p) => (
                  <li key={p.id}>
                    <button
                      disabled={busy}
                      aria-current={p.id === current.id ? 'page' : undefined}
                      onClick={() => {
                        void save(p.id)
                        setPanel('')
                      }}
                    >
                      {p.module.title} · {p.section.title}
                      {state.pages[p.id]?.completed ? ' · Completed' : ''}
                    </button>
                  </li>
                ))}
              </ol>
              {!matching.length && <p>No matching pages.</p>}
            </>
          )}
          {panel === 'glossary' && (
            <dl>
              {glossary.map(([term, meaning]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{meaning}</dd>
                </div>
              ))}
            </dl>
          )}
          {(panel === 'bookmarks' || panel === 'review') && (
            <>
              <h2>{panel === 'bookmarks' ? 'Your bookmarks' : 'Retrieval review'}</h2>
              {panel === 'review' && (
                <p>
                  Close the explanation and recall the idea first. “Understood” schedules another
                  review after 1, 3, 7, 14 or 30 days. “Review tomorrow” returns a weak page to the
                  beginning. These dates are study suggestions.
                </p>
              )}
              <ul>
                {pages
                  .filter((p) =>
                    panel === 'bookmarks' ? state.pages[p.id]?.bookmarked : state.pages[p.id]?.due,
                  )
                  .sort((a, b) =>
                    (state.pages[a.id]?.due ?? '').localeCompare(state.pages[b.id]?.due ?? ''),
                  )
                  .map((p) => (
                    <li key={p.id}>
                      <button
                        disabled={busy}
                        onClick={() => {
                          void save(p.id)
                          setPanel('')
                        }}
                      >
                        {p.module.title} · {p.section.title}
                        {panel === 'review'
                          ? ` · ${state.pages[p.id].due} ${state.pages[p.id].reviewStage === 0 ? '· Needs review' : ''}`
                          : ''}
                      </button>
                    </li>
                  ))}
              </ul>
              {!pages.some((p) =>
                panel === 'bookmarks' ? state.pages[p.id]?.bookmarked : state.pages[p.id]?.due,
              ) && <p>No pages saved here yet.</p>}
            </>
          )}
        </aside>
      )}
      {!!error && (
        <div role="alert">
          <ErrorBox error={error} />
          <p>
            Your edits remain in this window. Retry saving, or load the saved state if another
            window changed it.
          </p>
          <button disabled={busy} onClick={() => void save(current.id)}>
            Retry save
          </button>
          <button disabled={busy} onClick={() => void onReload()}>
            Load saved state (replace unsaved edits)
          </button>
        </div>
      )}
      <article className="av-page">
        <p className="av-eyebrow">
          {current.module.title} · Page {index + 1} of {pages.length}
        </p>
        <h2 tabIndex={-1} ref={heading}>
          {current.section.title}
        </h2>
        <p className="av-source">Source: {current.module.source}</p>
        <div className="av-page-body">
          {current.section.paragraphs.map((p, i) => (
            <p key={i}>
              <MathText>{p}</MathText>
            </p>
          ))}
          {current.section.formulaTex && (
            <div className="av-formula">
              <Formula tex={current.section.formulaTex} display />
            </div>
          )}
          {current.section.diagram && (
            <AviationDiagram key={current.section.diagram} kind={current.section.diagram} />
          )}
        </div>
        <Recall key={current.id} section={current.section} />
        {!!current.section.exerciseIds?.length && (
          <section className="av-linked">
            <h3>Apply this to the original questions</h3>
            <p>Answers and worked explanations appear after you submit a practice attempt.</p>
            <ul>
              {current.section.exerciseIds.map((id) => {
                const q = subject.exercises.find((e) => e.id === id)
                return q ? (
                  <li key={id}>
                    <button disabled={busy || dirty} onClick={() => onPractice(id)}>
                      {q.title}
                    </button>
                  </li>
                ) : null
              })}
            </ul>
            {dirty && <p>Save your note before opening a practice task.</p>}
          </section>
        )}
        <div className="av-understanding">
          <button disabled={busy} onClick={() => understood(true)}>
            {personal.completed
              ? 'Understood — schedule next review'
              : 'Understood — mark completed'}
          </button>
          <button disabled={busy} onClick={() => understood(false)}>
            Review tomorrow
          </button>
          <button
            disabled={busy}
            aria-pressed={personal.bookmarked}
            onClick={() => void save(current.id, { bookmarked: !personal.bookmarked })}
          >
            {personal.bookmarked ? 'Remove bookmark' : 'Bookmark page'}
          </button>
          {personal.due && <p>Next suggested review: {personal.due}</p>}
        </div>
        <details className="av-notes">
          <summary>Private notes {personal.note ? '· saved note' : ''}</summary>
          <label>
            Your note for this page
            <textarea
              rows={5}
              maxLength={4000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={busy}
            />
          </label>
          <button disabled={busy || !dirty} onClick={() => void save(current.id)}>
            Save note
          </button>
          <span role="status">{busy ? 'Saving…' : dirty ? 'Unsaved changes' : 'Saved'}</span>
        </details>
      </article>
      <footer className="av-pagination">
        <button disabled={index === 0 || busy} onClick={() => go(index - 1)}>
          Previous page
        </button>
        <span>
          {index + 1} / {pages.length} · Alt + ← / →
        </span>
        <button disabled={index === pages.length - 1 || busy} onClick={() => go(index + 1)}>
          Next page
        </button>
      </footer>
    </div>
  )
}

function Recall({ section }: { section: LearningModule['sections'][number] }) {
  const [answer, setAnswer] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [hint, setHint] = useState(false)
  const [reflection, setReflection] = useState('')
  const [model, setModel] = useState(false)
  const c = section.check
  let correct = false
  if (c) {
    const n = Number(answer.replace(',', '.'))
    correct =
      c.kind === 'numeric'
        ? answer.trim() !== '' &&
          Number.isFinite(n) &&
          Math.abs(n - Number(c.answer)) <= Math.max(1e-6, Math.abs(Number(c.answer)) * 0.005)
        : answer === c.answer
  }
  return (
    <section className="av-recall">
      <h3>Pause and retrieve</h3>
      {c && (
        <>
          <StudyField
            id={`learn-${section.title}`}
            field={{ id: 'check', label: c.prompt, kind: c.kind, options: c.options, unit: '' }}
            value={answer}
            onChange={(v) => {
              setAnswer(v)
              setRevealed(false)
            }}
            disabled={false}
          />
          <button disabled={!answer.trim()} onClick={() => setRevealed(true)}>
            Check reasoning
          </button>
          {revealed && (
            <div role="status">
              <strong>{correct ? 'Correct.' : 'Revisit this step.'}</strong>
              <p>
                <MathText>{c.explanation}</MathText>
              </p>
              {!correct && <p>Expected: {c.answer}</p>}
            </div>
          )}
        </>
      )}
      <label>
        {section.recall}
        <textarea
          rows={3}
          value={reflection}
          maxLength={1500}
          onChange={(e) => setReflection(e.target.value)}
          placeholder="Explain, sketch on paper, or work through the numbers before revealing the model."
        />
      </label>
      <button aria-expanded={hint} onClick={() => setHint(!hint)}>
        First hint
      </button>
      {hint && (
        <p>
          Identify the reference direction or level, what is fixed, and the relationship that
          changes. Check units before calculating.
        </p>
      )}
      <button aria-expanded={model} onClick={() => setModel(!model)}>
        Compare with model answer
      </button>
      {model && (
        <div className="av-model">
          <MathText>{section.modelAnswer}</MathText>
          <p>
            Self-check: Did you state the cause, use the right reference and name the assumptions?
            This explanation is for comparison; your free text is not automatically graded.
          </p>
        </div>
      )}
    </section>
  )
}

function AviationExam({ subject, initialId }: { subject: Subject; initialId: string | null }) {
  const client = useQueryClient()
  const progress = useQuery({
    queryKey: ['study', 'progress', subject.id, '1'],
    queryFn: () => api<Progress>(`/study/progress?subjectId=${subject.id}&midtermId=1`),
  })
  const [topic, setTopic] = useState('all')
  const [search, setSearch] = useState('')
  const [queue, setQueue] = useState<Exercise[]>(
    initialId ? subject.exercises.filter((q) => q.id === initialId) : [],
  )
  const [paperId, setPaperId] = useState<string | undefined>()
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, Record<string, string>>>({})
  const [body, setBody] = useState<Attempt | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [hint, setHint] = useState(false)
  const [historyError, setHistoryError] = useState<unknown>(null)
  const [historyBusy, setHistoryBusy] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const save = useMutation({
    mutationFn: (b: Attempt) => api<Result>('/study/attempts', { method: 'POST', body: b }),
    retry: false,
    onSuccess: (r) => {
      setResult(r)
      void client.invalidateQueries({ queryKey: ['study', 'progress', subject.id] })
    },
  })
  const current = queue[index]
  const start = (qs: Exercise[], paper?: string) => {
    setQueue(qs)
    setPaperId(paper)
    setIndex(0)
    setAnswers({})
    setBody(null)
    setResult(null)
    setHint(false)
    save.reset()
  }
  const submit = () => {
    const b = body ?? {
      requestId: crypto.randomUUID(),
      subjectId: subject.id,
      midtermId: '1',
      version: subject.version,
      mode: paperId ? ('MOCK' as const) : ('PRACTICE' as const),
      ...(paperId ? { paperId } : {}),
      submissions: queue.map((q) => ({ exerciseId: q.id, answers: answers[q.id] ?? {} })),
    }
    setBody(b)
    save.mutate(b)
  }
  const move = (i: number) => {
    setIndex(i)
    setHint(false)
  }
  useEffect(() => {
    heading.current?.focus()
  }, [current?.id, result])
  const completed = (id: string) => progress.data?.exercises.find((e) => e.exerciseId === id)
  const next = () => {
    const i = subject.exercises.findIndex((e) => e.id === current?.id)
    if (i + 1 < subject.exercises.length) start([subject.exercises[i + 1]])
  }
  const openHistory = async (id: string) => {
    setHistoryBusy(true)
    setHistoryError(null)
    try {
      const r = await api<Result>(`/study/attempts/${id}`)
      setQueue([])
      setResult(r)
    } catch (e) {
      setHistoryError(e)
    } finally {
      setHistoryBusy(false)
    }
  }
  if (result)
    return (
      <div className="av-exam">
        <h2 tabIndex={-1} ref={heading}>
          Your review · {result.earned}/{result.possible}
        </h2>
        <p>
          Study points, not an official exam grade. Open explanations have a self-check rubric and
          are excluded from the automatic score.
        </p>
        <button
          onClick={() => {
            setResult(null)
            setQueue([])
            setBody(null)
          }}
        >
          Return to task library
        </button>
        {!paperId && current && subject.exercises.at(-1)?.id !== current.id && (
          <button onClick={next}>Next Task</button>
        )}
        {result.exercises.map((r) => (
          <article className="av-result" key={r.exerciseId}>
            <h3>
              {r.question.title} · {r.earned}/{r.possible}
            </h3>
            <p>{r.question.prompt}</p>
            {r.question.visual && (
              <AviationSourceFigure
                kind={r.question.visual.kind}
                caption={r.question.visual.caption}
              />
            )}
            <dl>
              {r.fields.map((f) => (
                <div key={f.id}>
                  <dt>
                    {r.question.fields.find((q) => q.id === f.id)?.label} ·{' '}
                    {f.points === 0 ? 'Self-check' : f.correct ? 'Correct' : 'Review'}
                  </dt>
                  <dd>Your response: {f.answer || 'No answer'}</dd>
                  <dd>
                    {f.points === 0 ? 'Model answer' : 'Expected'}:{' '}
                    {f.expected.replaceAll('|', ' or ')}
                  </dd>
                </div>
              ))}
            </dl>
            <ol>
              {r.steps.map((s, i) => (
                <li key={i}>
                  <MathText>{s}</MathText>
                </li>
              ))}
            </ol>
            <p className="av-source">{r.question.source?.reference}</p>
          </article>
        ))}
      </div>
    )
  if (current)
    return (
      <div className="av-exam">
        <div className="av-tools">
          <button
            disabled={save.isPending}
            onClick={() => {
              setQueue([])
              setBody(null)
              save.reset()
            }}
          >
            End current attempt
          </button>
          <span>
            {paperId ? 'Source mock' : 'Practice'} · {index + 1}/{queue.length}
          </span>
        </div>
        <p>
          {paperId
            ? 'All answers stay hidden until the whole paper is submitted. You can leave answers blank.'
            : 'Submit your answer to see the worked reasoning. Use Next Task after the result.'}{' '}
          Refreshing leaves this unsaved attempt.
        </p>
        {paperId && (
          <details>
            <summary>
              Question navigator ·{' '}
              {queue.filter((q) => Object.values(answers[q.id] ?? {}).some((v) => v.trim())).length}{' '}
              answered
            </summary>
            <div className="av-question-nav">
              {queue.map((q, i) => (
                <button
                  key={q.id}
                  aria-current={i === index ? 'step' : undefined}
                  onClick={() => move(i)}
                >
                  {i + 1}
                  {Object.values(answers[q.id] ?? {}).some((v) => v.trim()) ? ' ✓' : ''}
                </button>
              ))}
            </div>
          </details>
        )}
        <article>
          <p className="av-source">{current.source?.reference}</p>
          <h2 tabIndex={-1} ref={heading}>
            {current.title}
          </h2>
          <p className="av-original">{current.prompt}</p>
          {current.visual && (
            <AviationSourceFigure kind={current.visual.kind} caption={current.visual.caption} />
          )}
          <p className="av-caption">
            Original wording and answer order retained. Input labels and study explanations are
            added. Numeric values accept decimal comma or point; use the displayed unit. Source
            approximations are explained after submission.
          </p>
          {current.fields.map((f) =>
            f.kind === 'reflection' ? (
              <label key={f.id}>
                {f.label} (self-check, no automatic points)
                <textarea
                  rows={5}
                  maxLength={256}
                  disabled={!!body}
                  value={answers[current.id]?.[f.id] ?? ''}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      [current.id]: { ...answers[current.id], [f.id]: e.target.value },
                    })
                  }
                />
              </label>
            ) : (
              <StudyField
                key={`${current.id}-${f.id}`}
                id={`${current.id}-${f.id}`}
                field={f}
                value={answers[current.id]?.[f.id] ?? ''}
                onChange={(value) =>
                  setAnswers({
                    ...answers,
                    [current.id]: { ...answers[current.id], [f.id]: value },
                  })
                }
                disabled={!!body}
              />
            ),
          )}
          {!paperId && (
            <>
              <button aria-expanded={hint} onClick={() => setHint(!hint)}>
                Show hint
              </button>
              {hint && <p>{current.hint}</p>}
            </>
          )}
        </article>
        <div className="av-pagination">
          <button disabled={index === 0} onClick={() => move(index - 1)}>
            Previous question
          </button>
          {index < queue.length - 1 && (
            <button onClick={() => move(index + 1)}>Next question</button>
          )}
          <button disabled={save.isPending} onClick={submit}>
            {save.isPending
              ? 'Saving…'
              : body
                ? 'Retry same submission'
                : paperId
                  ? 'Submit whole paper'
                  : 'Check answer'}
          </button>
        </div>
        {save.error && <ErrorBox error={save.error} />}
      </div>
    )
  const filtered = subject.exercises.filter(
    (e) =>
      (topic === 'all' || e.topic === topic) &&
      (e.title + ' ' + e.prompt).toLowerCase().includes(search.toLowerCase()),
  )
  return (
    <div className="av-exam">
      <h2>Exam preparation</h2>
      <p>
        All {subject.exercises.length} supplied exercises are available unchanged: 88 meteorology
        questions, 13 practical problems, 15 principles-of-flight checks and 4 lecture calculations.
        No official paper length, pass mark or time limit is inferred.
      </p>
      <section>
        <h3>Source mock papers</h3>
        <ul className="av-papers">
          {subject.papers?.map((p) => (
            <li key={p.id}>
              <h4>{p.title}</h4>
              <p>{p.description}</p>
              <button
                onClick={() =>
                  start(
                    p.exerciseIds.map((id) => subject.exercises.find((e) => e.id === id)!),
                    p.id,
                  )
                }
              >
                Start {p.exerciseIds.length}-question paper
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Practise one task</h3>
        <div className="av-filters">
          <label>
            Topic
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="all">All topics</option>
              {[...new Set(subject.exercises.map((e) => e.topic))].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Search questions
            <input value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </div>
        {progress.error && <ErrorBox error={progress.error} />}
        <ul className="av-task-list">
          {filtered.map((q) => {
            const p = completed(q.id)
            return (
              <li key={q.id}>
                <button onClick={() => start([q])}>{q.title}</button>
                <span>{q.topic}</span>
                <span>
                  {p ? `Completed · Best ${p.bestEarned}/${p.possible}` : 'Not yet attempted'}
                </span>
              </li>
            )
          })}
        </ul>
        {!filtered.length && <p>No matching tasks.</p>}
      </section>
      <section>
        <h3>Your recent practice</h3>
        <p>
          Points accumulated: {progress.data?.total.earned ?? 0} /{' '}
          {progress.data?.total.possible ?? 0} across {progress.data?.total.attempts ?? 0}{' '}
          submissions.
        </p>
        {!!historyError && <ErrorBox error={historyError} />}
        <ul>
          {progress.data?.recent.map((r) => (
            <li key={r.id}>
              <button disabled={historyBusy} onClick={() => void openHistory(r.id)}>
                {attemptDate(r.createdAt ?? r.created_at)} · {r.mode} · {r.earned}/{r.possible}
              </button>
            </li>
          ))}
        </ul>
        {progress.data?.recent.length === 0 && <p>No saved attempts yet.</p>}
      </section>
    </div>
  )
}
