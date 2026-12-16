import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import { MathText, Formula } from './MathText'
import { FormulaSheet, TaskFormula } from './RetakeFormulas'
import { retakeAnswer, retakeDate } from './retake'
import type { Attempt, Exercise, Progress, Result, Subject } from './types'
import './retake.css'

export function ChemistryRetake({
  subject,
  initialSection = 'guide',
}: {
  subject: Subject
  initialSection?: 'guide' | 'calculations' | 'formulas'
}) {
  const [hu, setHu] = useState(false)
  const t = (en: string, magyar: string) => (hu ? magyar : en)
  const [tab, setTab] = useState<
    'guide' | 'practice' | 'calculations' | 'formulas' | 'mock' | 'history'
  >(initialSection)
  const [collection, setCollection] = useState('all')
  const [topic, setTopic] = useState('all')
  const [origin, setOrigin] = useState('all')
  const [queue, setQueue] = useState<Exercise[]>([])
  const [index, setIndex] = useState(0)
  const [paperId, setPaperId] = useState<string>()
  const [answers, setAnswers] = useState<Record<string, Record<string, string>>>({})
  const [request, setRequest] = useState<Attempt | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [historyError, setHistoryError] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const client = useQueryClient()
  const progress = useQuery({
    queryKey: ['study', 'progress', 'chemistry', '2'],
    queryFn: () => api<Progress>('/study/progress?subjectId=chemistry&midtermId=2'),
  })
  const save = useMutation({
    mutationFn: (body: Attempt) => api<Result>('/study/attempts', { method: 'POST', body }),
    retry: false,
    onSuccess: (data) => {
      setResult(data)
      void client.invalidateQueries({ queryKey: ['study', 'progress', 'chemistry', '2'] })
    },
  })
  const focusIds = new Set(subject.papers?.find((p) => p.id === 'retake-f')?.exerciseIds.slice(-2))
  const groups = [
    {
      key: 'focus',
      label: t(
        'Water treatment, Gibbs energy and Hess’s law',
        'Vízlágyítás, Gibbs-szabadenergia és Hess-törvény',
      ),
    },
    { key: 'lecture', label: t('Lecture examples', 'Előadások példái') },
    {
      key: 'extension',
      label: t('Supplementary lecture practice', 'Kiegészítő diasoros gyakorlás'),
    },
    { key: 'other', label: t('Earlier exam practice', 'Korábbi ZH-gyakorlás') },
  ]
  const calculations = subject.exercises.filter((e) => e.fields[0]?.kind === 'numeric')
  function groupOf(e: Exercise) {
    if (focusIds.has(e.id) || e.id === 'chem-retake-methanol-h') return 'focus'
    if (e.source?.origin === 'lecture' || e.source?.origin === 'extension') return e.source.origin
    return 'other'
  }
  const sections = groups
    .map((g) => ({ ...g, items: calculations.filter((e) => groupOf(e) === g.key) }))
    .filter((g) => g.items.length)
  const visibleSections = sections.filter((g) => collection === 'all' || g.key === collection)
  const filtered =
    tab === 'formulas'
      ? calculations
      : tab === 'calculations'
        ? visibleSections.flatMap((g) => g.items)
        : subject.exercises.filter(
            (e) =>
              (topic === 'all' || e.topic === topic) &&
              (origin === 'all' || e.source?.origin === origin),
          )
  const current = queue[index]
  useEffect(() => {
    if (current || result) heading.current?.focus()
  }, [current, result])
  function start(tasks: Exercise[], paper?: string) {
    setQueue(tasks)
    setPaperId(paper)
    setIndex(0)
    setAnswers({})
    setRequest(null)
    setResult(null)
    save.reset()
  }
  function reset() {
    setQueue([])
    setResult(null)
    setRequest(null)
    save.reset()
  }
  function submit() {
    const body: Attempt = request ?? {
      requestId: crypto.randomUUID(),
      subjectId: 'chemistry',
      midtermId: '2',
      version: subject.version,
      mode: paperId ? 'MOCK' : 'PRACTICE',
      ...(paperId ? { paperId } : {}),
      submissions: queue.map((e) => ({ exerciseId: e.id, answers: answers[e.id] ?? {} })),
    }
    setRequest(body)
    save.mutate(body)
  }
  async function openHistory(id: string) {
    setHistoryLoading(true)
    setHistoryError(false)
    try {
      const data = await api<Result>(`/study/attempts/${encodeURIComponent(id)}`)
      reset()
      setResult(data)
    } catch {
      setHistoryError(true)
    } finally {
      setHistoryLoading(false)
    }
  }
  const sourceLabel = (value?: string) =>
    value === 'lecture'
      ? t('Lecture example', 'Diapélda')
      : value === 'extension'
        ? t('Extra practice', 'Kiegészítő példa')
        : value === 'observed'
          ? t('From a past paper', 'Korábbi ZH-ból')
          : value === 'reconstructed'
            ? t('Recalled family · new data', 'Felidézett típus · új adatok')
            : t('New question', 'Új feladat')
  const title = (e: Exercise) => (hu ? (e.hu?.title ?? e.title) : e.title)
  function taskList(items: Exercise[]) {
    return (
      <div className="retake-task-list">
        {items.map((e) => {
          const p = progress.data?.exercises.find((x) => x.exerciseId === e.id)
          const reference = e.source?.reference
          return (
            <button type="button" key={e.id} onClick={() => start([e])}>
              <span className="retake-badge">
                {sourceLabel(e.source?.origin)}
                {reference?.startsWith('L') && ` · ${reference}`}
              </span>
              <strong>{title(e)}</strong>
              <span>
                {p
                  ? `${t('Completed', 'Elkészült')} · ${t('Best', 'Legjobb')}: ${p.bestEarned}/${p.possible}`
                  : t('Not completed', 'Még nincs kész')}
              </span>
            </button>
          )
        })}
      </div>
    )
  }
  const active = !!current && !result
  return (
    <section className="retake" lang={hu ? 'hu' : 'en'}>
      <header className="retake-hero">
        <div>
          <p className="eyebrow">{t('CHEMISTRY · RETAKE LAB', 'KÉMIA · PÓTZH MŰHELY')}</p>
          <h1>{t('Prepare for the retake', 'Készülj a pótZH-ra')}</h1>
          <p>
            {t(
              'Understand the patterns. Explain the mechanism. Solve with units.',
              'Értsd a mintákat. Magyarázd a folyamatot. Számolj mértékegységekkel.',
            )}
          </p>
        </div>
        <div className="retake-languages" aria-label={t('Study language', 'Tanulási nyelv')}>
          <button type="button" aria-pressed={!hu} onClick={() => setHu(false)}>
            English
          </button>
          <button type="button" aria-pressed={hu} onClick={() => setHu(true)}>
            Magyar
          </button>
        </div>
        <div className="retake-stats">
          <span>
            <b>13 + 2</b>
            {t('Theory + calculations', 'Elmélet + számolás')}
          </span>
          <span>
            <b>40</b>
            {t('Points · 45 minutes', 'Pont · 45 perc')}
          </span>
          <span>
            <b>{subject.exercises.length}</b>
            {t('Practice tasks', 'Gyakorlófeladat')} · {subject.papers?.length ?? 0}{' '}
            {t('mock exams', 'próbaZH')}
          </span>
        </div>
      </header>
      {!active && !result && (
        <>
          <nav className="retake-tabs" aria-label={t('Retake sections', 'Felkészülési részek')}>
            {(['guide', 'practice', 'calculations', 'formulas', 'mock', 'history'] as const).map(
              (value, i) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={tab === value}
                  onClick={() => setTab(value)}
                >
                  {
                    [
                      t('Patterns & revision', 'Minták és ismétlés'),
                      t('Practice', 'Gyakorlás'),
                      t('Calculations', 'Számolások'),
                      t('Formula sheet', 'Képletgyűjtemény'),
                      t('Mock exams', 'PróbaZH-k'),
                      t('My results', 'Eredményeim'),
                    ][i]
                  }
                </button>
              ),
            )}
          </nav>
          {tab === 'guide' && (
            <>
              <p className="retake-notice">
                {t(
                  'Evidence-based preparation, not a prediction. Existing Chemistry midterm lessons and results remain in the previous midterm.',
                  'Forrásokra épülő felkészülés, nem jóslat. A korábbi kémia tananyag és eredmények az előző ZH-nál megmaradtak.',
                )}
              </p>
              <div className="retake-guides">
                {subject.retakeGuide?.map((g, i) => (
                  <article key={g.title}>
                    <span className="retake-number">{String(i + 1).padStart(2, '0')}</span>
                    <h2>{hu ? g.titleHu : g.title}</h2>
                    <p>{hu ? g.textHu : g.text}</p>
                    {g.formula && <Formula tex={g.formula} display />}
                  </article>
                ))}
              </div>
              <RetakeVisual kind="decay" hu={hu} />
              <button type="button" className="button" onClick={() => setTab('practice')}>
                {t('Start practicing', 'Kezdj gyakorolni')}
              </button>
            </>
          )}
          {tab === 'formulas' && (
            <FormulaSheet tasks={calculations} hu={hu} start={(e) => start([e])} />
          )}
          {tab === 'calculations' && (
            <>
              <h2>
                {t('Calculations', 'Számolások')} · {calculations.length}
              </h2>
              <p>
                {t(
                  'Start with the two photo-based tasks, then compare ΔG° and ΔH° for the same reaction. L and the numbers identify the lecture and slide. (I) marks an earlier edition. Enter answers in the displayed units within 0.5%.',
                  'Kezdd a fotó alapján készült két feladattal, majd hasonlítsd össze ugyanarra a reakcióra a ΔG° és ΔH° értékét. Az L utáni szám az előadást, a következő a diát jelöli. Az (I) a korábbi változatot jelenti. A megadott egységben számolj, a tűrés 0,5%.',
                )}
              </p>
              <div className="retake-filters">
                <label>
                  {t('Collection', 'Feladatcsoport')}
                  <select
                    value={collection}
                    onChange={(event) => setCollection(event.target.value)}
                  >
                    <option value="all">{t('All calculations', 'Minden számolás')}</option>
                    {sections.map((g) => (
                      <option value={g.key} key={g.key}>
                        {g.label} ({g.items.length})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <ProgressStatus />
              {visibleSections.map((g) => (
                <section key={g.key} className="retake-collection">
                  <h3>{g.label}</h3>
                  {taskList(g.items)}
                </section>
              ))}
            </>
          )}
          {tab === 'practice' && (
            <>
              <p>
                {t(
                  'Correct theory: +2 · Wrong theory: −1 · Blank: 0. Numeric answers: no penalty, 0.5% tolerance; use the displayed units.',
                  'Helyes elmélet: +2 · Hibás elmélet: −1 · Üres: 0. Számértéknél nincs levonás, a tűrés 0,5%; a kiírt egységet használd.',
                )}
              </p>
              <div className="retake-filters">
                <label>
                  {t('Topic', 'Téma')}
                  <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                    <option value="all">{t('All topics', 'Minden téma')}</option>
                    {[...new Set(subject.exercises.map((e) => e.topic))].map((x) => (
                      <option key={x} value={x}>
                        {hu ? (subject.exercises.find((e) => e.topic === x)?.hu?.topic ?? x) : x}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('Source', 'Eredet')}
                  <select value={origin} onChange={(e) => setOrigin(e.target.value)}>
                    <option value="all">{t('All sources', 'Minden eredet')}</option>
                    {['observed', 'original', 'reconstructed', 'lecture', 'extension'].map((x) => (
                      <option key={x} value={x}>
                        {sourceLabel(x)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <ProgressStatus />
              {taskList(filtered)}
              {!filtered.length && (
                <p>{t('No tasks match these filters.', 'Nincs a szűrőknek megfelelő feladat.')}</p>
              )}
            </>
          )}
          {tab === 'mock' && (
            <>
              <p className="retake-notice">
                {t(
                  'Set aside 45 minutes. Work without notes and write calculation steps on paper. Results and solutions appear only after submission. There is no automatic cutoff timer.',
                  'Szánj rá 45 percet. Jegyzet nélkül dolgozz, a számolásokat papíron vezesd le. Eredmény és megoldás csak beadás után jelenik meg. Nincs automatikus időkorlát.',
                )}
              </p>
              <div className="retake-guides">
                {subject.papers?.map((p) => (
                  <article key={p.id}>
                    <h2>{hu ? p.titleHu : p.title}</h2>
                    <p>{hu ? p.descriptionHu : p.description}</p>
                    <button
                      type="button"
                      onClick={() =>
                        start(
                          p.exerciseIds.map((id) => subject.exercises.find((e) => e.id === id)!),
                          p.id,
                        )
                      }
                    >
                      {t('Start paper', 'PróbaZH indítása')}
                    </button>
                  </article>
                ))}
              </div>
            </>
          )}
          {tab === 'history' && (
            <>
              <ProgressStatus />
              {historyLoading && <p role="status">{t('Loading result…', 'Eredmény betöltése…')}</p>}
              {historyError && (
                <p role="alert">
                  {t(
                    'Could not load this result. Please try again.',
                    'Nem sikerült betölteni az eredményt. Próbáld újra.',
                  )}
                </p>
              )}
              {progress.data && (
                <p>
                  {t('Saved attempts', 'Mentett próbálkozások')}: {progress.data.total.attempts} ·{' '}
                  {t('Accumulated points', 'Összegyűjtött pontok')}: {progress.data.total.earned}/
                  {progress.data.total.possible}
                </p>
              )}
              <div className="retake-task-list">
                {progress.data?.recent.map((r) => (
                  <button
                    type="button"
                    key={r.id}
                    disabled={historyLoading}
                    onClick={() => void openHistory(r.id)}
                  >
                    <strong>
                      {r.mode === 'MOCK' ? t('Mock exam', 'PróbaZH') : t('Practice', 'Gyakorlás')} ·{' '}
                      {r.earned}/{r.possible}
                    </strong>
                    <span>{retakeDate(r.createdAt ?? r.created_at, hu)}</span>
                  </button>
                ))}
              </div>
              {progress.data?.recent.length === 0 && (
                <p>
                  {t(
                    'Your first completed task will appear here.',
                    'Itt jelenik majd meg az első elkészült feladatod.',
                  )}
                </p>
              )}
            </>
          )}
        </>
      )}
      {active && (
        <article className="retake-session">
          <p>
            {paperId ? t('Mock exam', 'PróbaZH') : t('Practice', 'Gyakorlás')} · {index + 1}/
            {queue.length} · {current.fields.reduce((sum, f) => sum + (f.points ?? 1), 0)}{' '}
            {t('points', 'pont')}
          </p>
          <h2 tabIndex={-1} ref={heading}>
            {title(current)}
          </h2>
          {!paperId && (
            <p className="retake-badge">
              {sourceLabel(current.source?.origin)} · {current.source?.reference}
            </p>
          )}
          <p className="retake-prompt">
            <MathText>{hu ? (current.hu?.prompt ?? current.prompt) : current.prompt}</MathText>
          </p>
          {!paperId && <TaskFormula task={current} hu={hu} />}
          {!paperId && current.visual && <RetakeVisual kind={current.visual.kind} hu={hu} />}
          {current.fields.map((f) => {
            const local = hu ? current.hu?.fields.find((x) => x.id === f.id) : undefined
            const value = answers[current.id]?.[f.id] ?? ''
            return (
              <fieldset key={f.id} disabled={!!request || save.isPending}>
                <legend>
                  {local?.label ?? f.label} · {f.points} {t('points', 'pont')}
                </legend>
                {f.kind === 'choice' ? (
                  <>
                    <div className="retake-choices">
                      {f.options.map((option, i) => (
                        <label key={option} className={value === option ? 'selected' : ''}>
                          <input
                            type="radio"
                            name={`${current.id}-${f.id}`}
                            value={option}
                            checked={value === option}
                            onChange={() =>
                              setAnswers((a) => ({
                                ...a,
                                [current.id]: { ...a[current.id], [f.id]: option },
                              }))
                            }
                          />
                          <b>{'ABCD'[i]}</b>
                          <span>
                            <MathText>{local?.options[i] ?? option}</MathText>
                          </span>
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAnswers((a) => ({
                          ...a,
                          [current.id]: { ...a[current.id], [f.id]: '' },
                        }))
                      }
                    >
                      {t('Leave blank', 'Válasz törlése')}
                    </button>
                  </>
                ) : (
                  <label className="retake-numeric">
                    <span>
                      {local?.label ?? f.label} ({f.unit || t('dimensionless', 'dimenzió nélküli')})
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      maxLength={256}
                      value={value}
                      onChange={(event) =>
                        setAnswers((a) => ({
                          ...a,
                          [current.id]: { ...a[current.id], [f.id]: event.target.value },
                        }))
                      }
                    />
                    <small>
                      {t(
                        'Numbers, including decimals or scientific notation. Decimal comma is accepted.',
                        'Szám, tizedes vagy tudományos alakban is. Tizedesvessző is használható.',
                      )}
                    </small>
                  </label>
                )}
              </fieldset>
            )
          })}
          {!paperId && (
            <details>
              <summary>{t('Hint', 'Segítség')}</summary>
              <p>{hu ? current.hu?.hint : current.hint}</p>
            </details>
          )}
          <div className="retake-actions">
            {index > 0 && (
              <button type="button" disabled={save.isPending} onClick={() => setIndex(index - 1)}>
                {t('Previous', 'Előző')}
              </button>
            )}
            {index < queue.length - 1 ? (
              <button type="button" onClick={() => setIndex(index + 1)}>
                {t('Next task', 'Következő feladat')}
              </button>
            ) : (
              <button type="button" disabled={save.isPending} onClick={submit}>
                {save.isPending
                  ? t('Saving…', 'Mentés…')
                  : request
                    ? t('Retry saving the same answers', 'Ugyanazon válaszok mentése újra')
                    : t('Submit & evaluate', 'Beadás és kiértékelés')}
              </button>
            )}
            {!request && (
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      t(
                        'Discard this unsaved attempt?',
                        'Eldobod ezt a még nem mentett próbálkozást?',
                      ),
                    )
                  )
                    reset()
                }}
              >
                {t('Exit attempt', 'Kilépés')}
              </button>
            )}
          </div>
          {request && !save.isPending && !result && (
            <p role="alert">
              {t(
                'Saving failed. Your answers are locked to safely retry this same submission.',
                'A mentés nem sikerült. A válaszok zárolva maradnak, hogy ugyanazt a beadást biztonságosan újrapróbálhasd.',
              )}
            </p>
          )}
        </article>
      )}
      {result && (
        <div className="retake-results">
          <h2 tabIndex={-1} ref={heading}>
            {t('Your result', 'Eredményed')}: {result.earned}/{result.possible}
          </h2>
          <p>
            {t(
              'Saved. Theory uses +2/−1/0; calculations award the displayed intermediate numeric points. Written derivations are not automatically graded.',
              'Mentve. Elméleti pontozás: +2/−1/0; a számolások a kiírt köztes értékekre adnak pontot. Az írásos levezetést az app nem értékeli automatikusan.',
            )}
          </p>
          {result.exercises.map((r) => (
            <article key={r.exerciseId}>
              <h3>
                {title(r.question)} · {r.earned}/{r.possible}
              </h3>
              <span className="retake-badge">
                {sourceLabel(r.question.source?.origin)} · {r.question.source?.reference}
              </span>
              <p>
                <MathText>
                  {hu ? (r.question.hu?.prompt ?? r.question.prompt) : r.question.prompt}
                </MathText>
              </p>
              {r.fields.map((f) => (
                <div
                  className={`retake-feedback ${f.correct ? 'correct' : 'incorrect'}`}
                  key={f.id}
                >
                  <strong>
                    {hu
                      ? r.question.hu?.fields.find((x) => x.id === f.id)?.label
                      : r.question.fields.find((x) => x.id === f.id)?.label}{' '}
                    · {f.awarded ?? (f.correct ? f.points : 0)}/{f.points}
                  </strong>
                  <p>
                    {t('Your answer', 'Válaszod')}:{' '}
                    {f.answer ? (
                      <MathText>{retakeAnswer(r.question, f.id, f.answer, hu)}</MathText>
                    ) : (
                      t('Blank', 'Üres')
                    )}
                  </p>
                  <p>
                    {t('Expected', 'Helyes válasz')}:{' '}
                    <MathText>{retakeAnswer(r.question, f.id, f.expected, hu)}</MathText>{' '}
                    {r.question.fields.find((x) => x.id === f.id)?.unit}
                  </p>
                  <p>
                    <MathText>{hu ? (f.explanationHu ?? f.explanation) : f.explanation}</MathText>
                  </p>
                </div>
              ))}
              {r.question.fields[0]?.kind !== 'choice' && (
                <>
                  <RetakeVisual kind={r.question.visual?.kind ?? ''} hu={hu} />
                  <TaskFormula task={r.question} hu={hu} review />
                  <h4>{t('Step-by-step solution', 'Megoldás lépésről lépésre')}</h4>
                  <ol className="retake-working">
                    {(hu ? (r.stepsHu ?? r.steps) : r.steps).map((step, i) => (
                      <li key={i}>
                        <MathText>{step}</MathText>
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </article>
          ))}
          <div className="retake-actions">
            <button type="button" onClick={reset}>
              {t('Back to preparation', 'Vissza a felkészüléshez')}
            </button>
            {queue.length === 1 && (
              <button
                type="button"
                onClick={() => {
                  const pool = filtered.length ? filtered : subject.exercises
                  const at = pool.findIndex((e) => e.id === queue[0].id)
                  start([pool[(at + 1) % pool.length]])
                }}
              >
                {t('Next task', 'Következő feladat')}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )

  function ProgressStatus() {
    return progress.isPending ? (
      <p role="status">{t('Loading saved progress…', 'Mentett eredmények betöltése…')}</p>
    ) : progress.isError ? (
      <p role="alert">
        {t(
          'Progress could not be loaded. Completion labels may be unavailable.',
          'Az eredmények nem tölthetők be, ezért a kész jelölések hiányozhatnak.',
        )}{' '}
        <button type="button" onClick={() => void progress.refetch()}>
          {t('Retry', 'Újra')}
        </button>
      </p>
    ) : null
  }
}

function RetakeVisual({ kind, hu }: { kind: string; hu: boolean }) {
  const t = (en: string, magyar: string) => (hu ? magyar : en)
  if (kind === 'decay')
    return (
      <figure className="retake-visual">
        <figcaption>
          {t('Repeated halving · relative activity', 'Ismételt felezés · relatív aktivitás')}
        </figcaption>
        <div className="retake-decay">
          {[100, 50, 25, 12.5].map((p, i) => (
            <div key={p}>
              <div className="retake-bar" style={{ height: `${p + 8}px` }} />
              <b>{p}%</b>
              <span>{i} × T½</span>
            </div>
          ))}
        </div>
        <Formula tex="A/A_0=2^{-t/T_{1/2}}" display />
      </figure>
    )
  const methods: Record<string, string[]> = {
    lime: [
      t('Sum the lime demands in mmol/L', 'Mészigények összege mmol/l-ben'),
      t('Multiply by 56 for g/m³', 'Szorozz 56-tal a g/m³ értékhez'),
      t(
        'Scale by volume, then correct for purity if given',
        'Szorozz a térfogattal, majd ha kell, korrigálj a tisztasággal',
      ),
    ],
    hardness: [
      t('Identify Ca²⁺ and Mg²⁺ salts', 'Keresd a Ca²⁺- és Mg²⁺-sókat'),
      t('Convert mg/L to mmol/L', 'Válts mg/l-ről mmol/l-re'),
      t('Express both as CaO and add', 'Mindkettőt váltsd CaO-ra és add össze'),
    ],
    formation: [
      t('Match ΔG° or ΔH° and phase', 'Válaszd ki a ΔG° vagy ΔH° adatot és a halmazállapotot'),
      t('Multiply by each coefficient', 'Szorozz az együtthatókkal'),
      t('Products minus reactants', 'Termékek mínusz kiindulási anyagok'),
    ],
    hess: [
      t('Align the reactions', 'Állítsd irányba a reakciókat'),
      t('Reverse reaction → reverse sign', 'Fordított reakció → fordított előjel'),
      t('Cancel common species and add ΔH', 'Ejtsd ki a közös anyagokat, add össze a ΔH értékeket'),
    ],
    amount: [
      t('Sample mass', 'Mintatömeg'),
      'n = m / M',
      t('Count oxygen atoms per molecule', 'Számold meg az oxigénatomokat molekulánként'),
    ],
    ratio: [
      t('Cement mass', 'Cementtömeg'),
      t('Target water + extra water', 'Tervezett és hozzáadott víz'),
      t('Divide by cement mass', 'Ossz a cement tömegével'),
    ],
    kinetics: [
      t('Remaining fraction', 'Megmaradt hányad'),
      t('Take the natural logarithm', 'Vegyél természetes logaritmust'),
      t('Divide by −k and check time units', 'Ossz −k-val és ellenőrizd az időegységet'),
    ],
    ice: [
      t('Initial concentrations', 'Kezdeti koncentrációk'),
      t('Changes of −x and +2x', 'Változások −x és +2x'),
      t('Substitute into Kc', 'Helyettesíts be a Kc kifejezésébe'),
    ],
    lhv: [
      t('Water formed + initial moisture', 'Keletkező víz és eredeti nedvesség'),
      t('Vaporisation heat', 'Párolgáshő'),
      t('Subtract from HHV', 'Vond le az égéshőből'),
    ],
    boiler: [
      t('Heat water', 'Vízmelegítés'),
      t('Add evaporation heat', 'Add hozzá a párolgáshőt'),
      t('Account for efficiency and heating value', 'Ossz a hatásfokkal és a fűtőértékkel'),
    ],
    flow: [
      'A₁v₁ = A₂v₂',
      t('Kinetic energy change', 'Mozgási energia változása'),
      t('Elevation change → pressure', 'Magasságváltozás → nyomás'),
    ],
    viscosity: [
      t('Select references at 100 °C', 'Válassz referenciát 100 °C alapján'),
      t('Compare at 40 °C', 'Hasonlítsd össze 40 °C-on'),
      '100 × (L − U) / (L − H)',
    ],
    faraday: ['Q = It', 'n = Q / (zF)', 'm = nM'],
    nernst: [
      t('Cathode minus anode', 'Katód mínusz anód'),
      t('Ion activity ratio', 'Ionaktivitások aránya'),
      t('Apply the log₁₀ correction', 'Alkalmazd a log₁₀ korrekciót'),
    ],
    wash: [
      t('Total mass balance', 'Teljes tömegmérleg'),
      t('Ash balance', 'Hamumérleg'),
      t('Solve for both streams', 'Számítsd ki mindkét tömeget'),
    ],
    producer: [
      t('Carbon amount', 'Szén anyagmennyisége'),
      t('O₂ requirement → air volume', 'Oxigénigény → levegőtérfogat'),
      t('Add CO and carried N₂', 'Add össze a CO és a bevitt N₂ térfogatát'),
    ],
    watergas: [
      t('Carbon amount', 'Szén anyagmennyisége'),
      'C + H₂O → CO + H₂',
      t('Sum dry gas volumes', 'Add össze a száraz gázok térfogatát'),
    ],
    mixedgas: [
      t('Balance heat flows', 'Egyenlítsd ki a hőáramokat'),
      t('Steam per mole O₂', 'Gőzigény egy mol oxigénre'),
      t('Convert to kg per Nm³ of air', 'Váltsd át egy Nm³ levegőre jutó kg-ra'),
    ],
    thrust: [
      t('Split core and bypass', 'Oszd fel a tömegáramot'),
      t('Find both velocity changes', 'Határozd meg a két sebességváltozást'),
      t('Add momentum changes per second', 'Add össze a másodpercenkénti impulzusváltozásokat'),
    ],
  }
  const labels =
    methods[kind] ??
    (kind === 'air'
      ? [
          t('Air: O₂ + N₂', 'Levegő: O₂ + N₂'),
          t('Combustion consumes O₂', 'Az égés O₂-t fogyaszt'),
          t('Flue gas: residual O₂ + N₂', 'Füstgáz: maradék O₂ + N₂'),
        ]
      : kind === 'gas'
        ? [
            t('Fixed gas amount', 'Állandó anyagmennyiség'),
            t('Fixed volume', 'Állandó térfogat'),
            t('T rises → p rises', 'T nő → p nő'),
          ]
        : kind === 'corrosion'
          ? [
              t('Charge: j × area × time', 'Töltés: j × felület × idő'),
              t('Mass: QM / zF', 'Tömeg: QM / zF'),
              t('Thickness: mass / density / area', 'Vastagság: tömeg / sűrűség / felület'),
            ]
          : kind === 'electrolysis'
            ? [
                t('Current × time', 'Áram × idő'),
                t('Faraday: theoretical mass', 'Faraday: elméleti tömeg'),
                t('Multiply by efficiency', 'Szorzás az áramhatásfokkal'),
              ]
            : kind === 'gibbs'
              ? [
                  t('Enthalpy ΔH', 'Entalpia ΔH'),
                  t('Entropy contribution TΔS', 'Entrópiatag TΔS'),
                  t('Difference: ΔG', 'Különbség: ΔG'),
                ]
              : [])
  if (!labels.length) return null
  return (
    <figure className="retake-visual">
      <figcaption>{t('Reasoning map', 'Gondolatmenet')}</figcaption>
      <ol className="retake-flow">
        {labels.map((label) => (
          <li key={label}>{label}</li>
        ))}
      </ol>
    </figure>
  )
}
