import { createContext, useContext, useEffect, useRef, useState } from 'react'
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

const glossaryHu: [string, string][] = [
  [
    'Állásszög (angle of attack)',
    'A profil húrja és a relatív áramlás szöge. A bólintásnak és a beállítási szögnek más a viszonyítási alapja.',
  ],
  [
    'Szárnykarcsúság (AR)',
    'A fesztáv négyzete osztva a szárnyfelülettel. Nagyobb értéke csökkentheti az indukált ellenállást.',
  ],
  ['CAS', 'Kalibrált légsebesség. A műszer- és helyzeti hibával korrigált IAS.'],
  ['CG', 'Súlypont, a tömegeloszlásból adódó egyensúlyi pont.'],
  [
    'CL',
    'Felhajtóerő-tényező az L = ½ρV²SCL képletben. Függ az állásszögtől, a profiltól és az áramlási viszonyoktól.',
  ],
  [
    'DALR',
    'Száraz adiabatikus gradiens. Telítetlen légelem emelkedésekor kb. 3 °C hűlés 1000 lábanként.',
  ],
  ['Sűrűségi magasság (DA)', 'Az a magasság az ISA-ban, ahol a sűrűség a ténylegessel egyezik.'],
  [
    'Harmatpont',
    'Az a hőmérséklet, amelyre állandó nyomáson és vízgőztartalom mellett hűtve a levegő telítődik.',
  ],
  ['ELR', 'A környezet mért hőmérsékleti gradiense az adott helyen és időben.'],
  [
    'Geosztrofikus szél',
    'Ideális, állandósult áramlás az egyenes izobárokkal párhuzamosan. A nyomási gradiens hatását a Coriolis-erő kiegyenlíti.',
  ],
  ['IAS', 'Jelzett légsebesség a kalibrációs korrekciók előtt.'],
  ['ISA', 'Nemzetközi standard légkör, összehasonlításhoz használt légköri modell.'],
  ['LCL', 'Emelési kondenzációs szint. Itt telítődik először a felemelt légelem.'],
  [
    'Terhelési többes (n)',
    'A felhajtóerő és a súly aránya. Az n = 1/cos φ ideális, koordinált, vízszintes fordulóra igaz.',
  ],
  ['Nyomásmagasság (PA)', 'Az a magasság az ISA-ban, amelyhez a mért légnyomás tartozik.'],
  ['QFE', 'Nyomásbeállítás, amellyel a referenciahelyen közel nulla a jelzett magasság.'],
  [
    'QFF',
    'A tényleges vagy becsült hőmérséklettel tengerszintre átszámított állomási nyomás a felszíni időjárási térképen.',
  ],
  [
    'QNH',
    'Az a nyomásbeállítás, amellyel a referenciahelyen a repülőtér tengerszint feletti magasságát kapjuk.',
  ],
  [
    'SALR',
    'Telített adiabatikus gradiens. Változó, mert a kondenzáció részben ellensúlyozza a tágulási hűlést.',
  ],
  [
    'Statikus tartalék',
    'A súlypont távolsága a mögötte lévő semleges ponttól a közepes aerodinamikai húr arányában.',
  ],
  ['TAS', 'Valós légsebesség, a gép sebessége a környező levegőhöz képest.'],
  [
    'Va',
    'Az adott súlyhoz és konfigurációhoz tartozó manőverezési sebesség. Nem véd minden kormánykitéréstől vagy széllökéstől.',
  ],
  [
    'Vx / Vy',
    'A legjobb emelkedési szöghöz, illetve a legnagyobb függőleges emelkedési sebességhez tartozó légsebesség.',
  ],
]
const Language = createContext(false)
function useLanguage() {
  const hu = useContext(Language)
  return { hu, t: (en: string, magyar: string) => (hu ? magyar : en) }
}

function questionText(q: Exercise, hu: boolean) {
  return hu && q.hu ? q.hu : q
}

function answerText(q: Exercise, field: string, value: string, hu: boolean) {
  const index = q.fields.find((f) => f.id === field)?.options.indexOf(value) ?? -1
  return (hu ? q.hu?.fields.find((f) => f.id === field)?.options[index] : undefined) ?? value
}

export function AviationStudy({ subject }: { subject: Subject }) {
  const [hu, setHu] = useState(() => {
    try {
      return localStorage.getItem('aviation.language') === 'hu'
    } catch {
      return false
    }
  })
  const choose = (flag: boolean) => {
    setHu(flag)
    try {
      localStorage.setItem('aviation.language', flag ? 'hu' : 'en')
    } catch {
      /* The in-memory selection still works. */
    }
  }
  const t = (en: string, magyar: string) => (hu ? magyar : en)
  const [tab, setTab] = useState<'book' | 'exam'>('book')
  const [practice, setPractice] = useState<string | null>(null)
  return (
    <Language.Provider value={hu}>
      <section className="av-study" lang={t('en', 'hu')}>
        <header className="av-header">
          <div className="av-heading">
            <p className="av-eyebrow">{t('THE READING ROOM', 'TANULÓSZOBA')}</p>
            <div role="group" aria-label={t('Language', 'Nyelv')}>
              <button lang="en" aria-pressed={!hu} onClick={() => choose(false)}>
                English
              </button>
              <button lang="hu" aria-pressed={hu} onClick={() => choose(true)}>
                Magyar
              </button>
            </div>
          </div>
          <h1>{t(subject.title, 'Repülési és meteorológiai alapismeretek')}</h1>
          <p>
            {t(
              'A visual textbook and the original source exercises.',
              'Szemléltető tankönyv és az eredeti feladatsorok magyar fordítása.',
            )}
          </p>
          <nav aria-label={t('Preparation mode', 'Felkészülési mód')}>
            <button aria-pressed={tab === 'book'} onClick={() => setTab('book')}>
              {t('Textbook', 'Tankönyv')}
            </button>
            <button
              aria-pressed={tab === 'exam'}
              onClick={() => {
                if (tab === 'exam') return
                setPractice(null)
                setTab('exam')
              }}
            >
              {t('Exam preparation', 'Vizsgafelkészítő')}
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
    </Language.Provider>
  )
}

function AviationBook({
  subject,
  onPractice,
}: {
  subject: Subject
  onPractice: (id: string) => void
}) {
  const { hu } = useLanguage()
  const state = useQuery({
    queryKey: ['study', 'reading', subject.id],
    queryFn: () => api<ReadingState>(`/study/reading?subjectId=${subject.id}`),
  })
  const [reload, setReload] = useState(0)
  if (state.isPending) return hu ? <p role="status">Betöltés…</p> : <Loading />
  if (!state.data)
    return hu ? (
      <p role="alert">
        Az olvasási adatok nem elérhetők.{' '}
        <button onClick={() => void state.refetch()}>Újrapróbálás</button>
      </p>
    ) : (
      <ErrorBox error={state.error} />
    )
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
  const { hu, t } = useLanguage()
  const client = useQueryClient()
  const pages = (subject.modules ?? []).flatMap((module) =>
    module.sections.map((original, i) => ({
      module,
      title: hu ? (module.titleHu ?? module.title) : module.title,
      section: hu ? (module.sectionsHu?.[i] ?? original) : original,
      original,
      id: `${module.id}/${i}`,
    })),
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
    (p.title + ' ' + p.section.title + ' ' + p.section.paragraphs.join(' '))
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
          {t('Contents & search', 'Tartalom és keresés')}
        </button>
        <button
          aria-expanded={panel === 'glossary'}
          onClick={() => setPanel(panel === 'glossary' ? '' : 'glossary')}
        >
          {t('Glossary', 'Fogalomtár')}
        </button>
        <button
          aria-expanded={panel === 'bookmarks'}
          onClick={() => setPanel(panel === 'bookmarks' ? '' : 'bookmarks')}
        >
          {t('Bookmarks', 'Könyvjelzők')}
        </button>
        <button
          aria-expanded={panel === 'review'}
          onClick={() => setPanel(panel === 'review' ? '' : 'review')}
        >
          {t(`Review (${due.length} due)`, `Ismétlés (${due.length} esedékes)`)}
        </button>
        <span>
          {Object.values(state.pages).filter((p) => p.completed).length}/{pages.length}{' '}
          {t('pages understood', 'oldalt értettél meg')}
        </span>
      </div>
      {panel && (
        <aside
          className="av-panel"
          aria-label={
            hu
              ? (
                  {
                    contents: 'Tartalom',
                    glossary: 'Fogalomtár',
                    bookmarks: 'Könyvjelzők',
                    review: 'Ismétlés',
                  } as Record<string, string>
                )[panel]
              : panel
          }
        >
          <button className="av-close" onClick={() => setPanel('')}>
            {t('Close panel', 'Panel bezárása')}
          </button>
          {panel === 'contents' && (
            <>
              <label>
                {t('Search textbook', 'Keresés a tankönyvben')}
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
                      {p.title} · {p.section.title}
                      {state.pages[p.id]?.completed ? t(' · Completed', ' · Kész') : ''}
                    </button>
                  </li>
                ))}
              </ol>
              {!matching.length && <p>{t('No matching pages.', 'Nincs ilyen oldal.')}</p>}
            </>
          )}
          {panel === 'glossary' && (
            <dl>
              {(hu ? glossaryHu : glossary).map(([term, meaning]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{meaning}</dd>
                </div>
              ))}
            </dl>
          )}
          {(panel === 'bookmarks' || panel === 'review') && (
            <>
              <h2>
                {panel === 'bookmarks'
                  ? t('Your bookmarks', 'Könyvjelzőid')
                  : t('Retrieval review', 'Ismétlés emlékezetből')}
              </h2>
              {panel === 'review' && (
                <p>
                  {t(
                    'Close the explanation and recall the idea first. “Understood” schedules another review after 1, 3, 7, 14 or 30 days. “Review tomorrow” returns a weak page to the beginning. These dates are study suggestions.',
                    'Csukd be a magyarázatot, és próbáld felidézni a lényeget. A „Megértettem” után 1, 3, 7, 14 vagy 30 nap múlva javaslunk ismétlést. A „Holnap újra” újraindítja ezt a sorozatot.',
                  )}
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
                        {p.title} · {p.section.title}
                        {panel === 'review'
                          ? ` · ${state.pages[p.id].due} ${state.pages[p.id].reviewStage === 0 ? t('· Needs review', '· Ismétlendő') : ''}`
                          : ''}
                      </button>
                    </li>
                  ))}
              </ul>
              {!pages.some((p) =>
                panel === 'bookmarks' ? state.pages[p.id]?.bookmarked : state.pages[p.id]?.due,
              ) && <p>{t('No pages saved here yet.', 'Még nincs itt mentett oldal.')}</p>}
            </>
          )}
        </aside>
      )}
      {!!error && (
        <div role="alert">
          {hu ? (
            <p role="alert">A művelet nem sikerült. Ellenőrizd a kapcsolatot és próbáld újra.</p>
          ) : (
            <ErrorBox error={error} />
          )}
          <p>
            {t(
              'Your edits remain in this window. Retry saving, or load the saved state if another window changed it.',
              'A módosításaid ebben az ablakban megmaradtak. Próbáld újra a mentést, vagy töltsd be a másik ablakban mentett állapotot.',
            )}
          </p>
          <button disabled={busy} onClick={() => void save(current.id)}>
            {t('Retry save', 'Mentés újra')}
          </button>
          <button disabled={busy} onClick={() => void onReload()}>
            {t(
              'Load saved state (replace unsaved edits)',
              'Mentett állapot betöltése a helyi módosítások helyett',
            )}
          </button>
        </div>
      )}
      <article className="av-page">
        <p className="av-eyebrow">
          {current.title} · {t('Page', 'Oldal')} {index + 1} {t('of', '/')} {pages.length}
        </p>
        <h2 tabIndex={-1} ref={heading}>
          {current.section.title}
        </h2>
        <p className="av-source">
          {t('Source', 'Forrás')}: {current.module.source}
        </p>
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
            <AviationDiagram hu={hu} key={current.section.diagram} kind={current.section.diagram} />
          )}
        </div>
        <Recall key={current.id} section={current.section} original={current.original} />
        {!!current.section.exerciseIds?.length && (
          <section className="av-linked">
            <h3>{t('Apply this to the original questions', 'Kapcsolódó eredeti feladatok')}</h3>
            <p>
              {t(
                'Answers and worked explanations appear after you submit a practice attempt.',
                'A helyes választ és a levezetést beadás után láthatod.',
              )}
            </p>
            <ul>
              {current.section.exerciseIds.map((id) => {
                const q = subject.exercises.find((e) => e.id === id)
                return q ? (
                  <li key={id}>
                    <button disabled={busy || dirty} onClick={() => onPractice(id)}>
                      {questionText(q, hu).title}
                    </button>
                  </li>
                ) : null
              })}
            </ul>
            {dirty && (
              <p>
                {t(
                  'Save your note before opening a practice task.',
                  'A feladat megnyitása előtt mentsd el a jegyzetedet.',
                )}
              </p>
            )}
          </section>
        )}
        <div className="av-understanding">
          <button disabled={busy} onClick={() => understood(true)}>
            {personal.completed
              ? t('Understood — schedule next review', 'Megértettem – következő ismétlés ütemezése')
              : t('Understood — mark completed', 'Megértettem – készre jelölés')}
          </button>
          <button disabled={busy} onClick={() => understood(false)}>
            {t('Review tomorrow', 'Holnap újra')}
          </button>
          <button
            disabled={busy}
            aria-pressed={personal.bookmarked}
            onClick={() => void save(current.id, { bookmarked: !personal.bookmarked })}
          >
            {personal.bookmarked
              ? t('Remove bookmark', 'Könyvjelző törlése')
              : t('Bookmark page', 'Oldal megjelölése')}
          </button>
          {personal.due && (
            <p>
              {t('Next suggested review', 'Javasolt ismétlés')}: {personal.due}
            </p>
          )}
        </div>
        <details className="av-notes">
          <summary>
            {t('Private notes', 'Saját jegyzetek')}{' '}
            {personal.note ? t('· saved note', '· mentett jegyzet') : ''}
          </summary>
          <label>
            {t('Your note for this page', 'Jegyzeted ehhez az oldalhoz')}
            <textarea
              rows={5}
              maxLength={4000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={busy}
            />
          </label>
          <button disabled={busy || !dirty} onClick={() => void save(current.id)}>
            {t('Save note', 'Jegyzet mentése')}
          </button>
          <span role="status">
            {busy
              ? t('Saving…', 'Mentés…')
              : dirty
                ? t('Unsaved changes', 'Nem mentett módosítások')
                : t('Saved', 'Mentve')}
          </span>
        </details>
      </article>
      <footer className="av-pagination">
        <button disabled={index === 0 || busy} onClick={() => go(index - 1)}>
          {t('Previous page', 'Előző oldal')}
        </button>
        <span>
          {index + 1} / {pages.length} · Alt + ← / →
        </span>
        <button disabled={index === pages.length - 1 || busy} onClick={() => go(index + 1)}>
          {t('Next page', 'Következő oldal')}
        </button>
      </footer>
    </div>
  )
}

type Page = LearningModule['sections'][number]
function Recall({ section, original }: { section: Page; original: Page }) {
  const { hu, t } = useLanguage()
  const [answer, setAnswer] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [hint, setHint] = useState(false)
  const [reflection, setReflection] = useState('')
  const [model, setModel] = useState(false)
  const c = original.check
  const text = section.check ?? c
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
      <h3>{t('Pause and retrieve', 'Idézd fel emlékezetből')}</h3>
      {c && text && (
        <>
          <StudyField
            hu={hu}
            optionLabels={text.options}
            id={`learn-${original.title}`}
            field={{ id: 'check', label: text.prompt, kind: c.kind, options: c.options, unit: '' }}
            value={answer}
            onChange={(v) => {
              setAnswer(v)
              setRevealed(false)
            }}
            disabled={false}
          />
          <button disabled={!answer.trim()} onClick={() => setRevealed(true)}>
            {t('Check reasoning', 'Válasz ellenőrzése')}
          </button>
          {revealed && (
            <div role="status">
              <strong>
                {correct
                  ? t('Correct.', 'Helyes.')
                  : t('Revisit this step.', 'Nézd át újra ezt a lépést.')}
              </strong>
              <p>
                <MathText>{text.explanation}</MathText>
              </p>
              {!correct && (
                <p>
                  {t('Expected', 'Helyes válasz')}: {text.answer}
                </p>
              )}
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
          placeholder={t(
            'Explain, sketch on paper, or work through the numbers before revealing the model.',
            'Előbb fogalmazd meg a válaszod, rajzolj vagy számolj papíron, majd nézd meg a mintát.',
          )}
        />
      </label>
      <button aria-expanded={hint} onClick={() => setHint(!hint)}>
        {t('First hint', 'Segítség')}
      </button>
      {hint && (
        <p>
          {t(
            'Identify the reference direction or level, what is fixed, and the relationship that changes. Check units before calculating.',
            'Azonosítsd a viszonyítási irányt vagy szintet. Mi állandó és mi változik? Számolás előtt ellenőrizd a mértékegységeket.',
          )}
        </p>
      )}
      <button aria-expanded={model} onClick={() => setModel(!model)}>
        {t('Compare with model answer', 'Összevetés a mintaválasszal')}
      </button>
      {model && (
        <div className="av-model">
          <MathText>{section.modelAnswer}</MathText>
          <p>
            {t(
              'Self-check: Did you state the cause, use the right reference and name the assumptions? This explanation is for comparison; your free text is not automatically graded.',
              'Megnevezted az okot, a viszonyítási alapot és a feltételezéseket? A minta az önellenőrzést segíti. A szöveges válaszra nem jár automatikus pont.',
            )}
          </p>
        </div>
      )}
    </section>
  )
}

function AviationExam({ subject, initialId }: { subject: Subject; initialId: string | null }) {
  const { hu, t } = useLanguage()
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
  const localized = current && questionText(current, hu)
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
          {t('Your review', 'Kiértékelés')} · {result.earned}/{result.possible}
        </h2>
        <p>
          {t(
            'Study points, not an official exam grade. Open explanations have a self-check rubric and are excluded from the automatic score.',
            'Ez gyakorlási pontszám. A szöveges kifejtést a minta alapján magad ellenőrizheted, az automatikus pontszámba nem számít bele.',
          )}
        </p>
        <button
          onClick={() => {
            setResult(null)
            setQueue([])
            setBody(null)
          }}
        >
          {t('Return to task library', 'Vissza a feladatokhoz')}
        </button>
        {!paperId && current && subject.exercises.at(-1)?.id !== current.id && (
          <button onClick={next}>{t('Next Task', 'Következő feladat')}</button>
        )}
        {result.exercises.map((r) => (
          <article className="av-result" key={r.exerciseId}>
            <h3>
              {questionText(r.question, hu).title} · {r.earned}/{r.possible}
            </h3>
            <p>{questionText(r.question, hu).prompt}</p>
            {r.question.visual && (
              <AviationSourceFigure
                hu={hu}
                kind={r.question.visual.kind}
                caption={r.question.visual.caption}
              />
            )}
            <dl>
              {r.fields.map((f) => (
                <div key={f.id}>
                  <dt>
                    {questionText(r.question, hu).fields.find((q) => q.id === f.id)?.label} ·{' '}
                    {f.points === 0
                      ? t('Self-check', 'Önellenőrzés')
                      : f.correct
                        ? t('Correct', 'Helyes')
                        : t('Review', 'Ismétlés')}
                  </dt>
                  <dd>
                    {t('Your response', 'Válaszod')}:{' '}
                    {f.answer
                      ? answerText(r.question, f.id, f.answer, hu)
                      : t('No answer', 'Nincs válasz')}
                  </dd>
                  <dd>
                    {f.points === 0
                      ? t('Model answer', 'Mintaválasz')
                      : t('Expected', 'Helyes válasz')}
                    :{' '}
                    {hu && f.points === 0 && r.stepsHu?.length ? (
                      <MathText>{r.stepsHu[0]}</MathText>
                    ) : (
                      answerText(r.question, f.id, f.expected, hu).replaceAll(
                        '|',
                        t(' or ', ' vagy '),
                      )
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <ol>
              {(hu ? (r.stepsHu ?? r.steps) : r.steps).map((s, i) => (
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
            {t('End current attempt', 'Próbálkozás befejezése')}
          </button>
          <span>
            {paperId ? t('Source mock', 'Próbavizsga') : t('Practice', 'Gyakorlás')} · {index + 1}/
            {queue.length}
          </span>
        </div>
        <p>
          {paperId
            ? t(
                'All answers stay hidden until the whole paper is submitted. You can leave answers blank.',
                'A megoldások csak a teljes feladatsor beadása után jelennek meg. A válaszok üresen hagyhatók.',
              )
            : t(
                'Submit your answer to see the worked reasoning. Use Next Task after the result.',
                'A levezetést beadás után látod. Az eredmény mellett a Következő feladat gombbal léphetsz tovább.',
              )}{' '}
          {t(
            'Refreshing leaves this unsaved attempt.',
            'Frissítéskor a még be nem adott válaszok elvesznek.',
          )}
        </p>
        {paperId && (
          <details>
            <summary>
              {t('Question navigator', 'Kérdések')} ·{' '}
              {queue.filter((q) => Object.values(answers[q.id] ?? {}).some((v) => v.trim())).length}{' '}
              {t('answered', 'megválaszolva')}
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
            {localized.title}
          </h2>
          <p className="av-original">{localized.prompt}</p>
          {current.visual && (
            <AviationSourceFigure
              hu={hu}
              kind={current.visual.kind}
              caption={current.visual.caption}
            />
          )}
          <p className="av-caption">
            {t(
              'Original wording and answer order retained. Input labels and study explanations are added. Numeric values accept decimal comma or point; use the displayed unit. Source approximations are explained after submission.',
              'Az eredeti kérdés magyar fordítását látod, a válaszok sorrendje változatlan. Az angol eredetihez válts nyelvet. Számoknál pontot és vesszőt is használhatsz. A megadott egységben válaszolj. A közelítéseket beadás után magyarázzuk el.',
            )}
          </p>
          {current.fields.map((f) =>
            f.kind === 'reflection' ? (
              <label key={f.id}>
                {localized.fields.find((x) => x.id === f.id)?.label}{' '}
                {t('(self-check, no automatic points)', '(önellenőrzés, automatikus pont nélkül)')}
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
                hu={hu}
                optionLabels={localized.fields.find((x) => x.id === f.id)?.options}
                field={{
                  ...f,
                  label: localized.fields.find((x) => x.id === f.id)?.label ?? f.label,
                }}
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
                {t('Show hint', 'Segítség')}
              </button>
              {hint && <p>{localized.hint}</p>}
            </>
          )}
        </article>
        <div className="av-pagination">
          <button disabled={index === 0} onClick={() => move(index - 1)}>
            {t('Previous question', 'Előző kérdés')}
          </button>
          {index < queue.length - 1 && (
            <button onClick={() => move(index + 1)}>
              {t('Next question', 'Következő kérdés')}
            </button>
          )}
          <button disabled={save.isPending} onClick={submit}>
            {save.isPending
              ? t('Saving…', 'Mentés…')
              : body
                ? t('Retry same submission', 'Beadás újrapróbálása')
                : paperId
                  ? t('Submit whole paper', 'Teljes feladatsor beadása')
                  : t('Check answer', 'Válasz ellenőrzése')}
          </button>
        </div>
        {save.error &&
          (hu ? (
            <p role="alert">A művelet nem sikerült. Ellenőrizd a kapcsolatot és próbáld újra.</p>
          ) : (
            <ErrorBox error={save.error} />
          ))}
      </div>
    )
  const filtered = subject.exercises.filter(
    (e) =>
      (topic === 'all' || e.topic === topic) &&
      [e.title, e.prompt, e.hu?.title, e.hu?.prompt]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase()),
  )
  return (
    <div className="av-exam">
      <h2>{t('Exam preparation', 'Vizsgafelkészítő')}</h2>
      <p>
        {t(
          `All ${subject.exercises.length} supplied exercises are available unchanged: 88 meteorology questions, 13 practical problems, 15 principles-of-flight checks and 4 lecture calculations. No official paper length, pass mark or time limit is inferred.`,
          `A ${subject.exercises.length} feladat között 88 meteorológiai kérdés, 13 gyakorlati példa, 15 repüléselméleti önellenőrzés és 4 előadási számítás van. A hivatalos kérdésszám, ponthatár és időkeret nem ismert.`,
        )}
      </p>
      <section>
        <h3>{t('Source mock papers', 'Próbavizsgák az eredeti feladatokkal')}</h3>
        <ul className="av-papers">
          {subject.papers?.map((p) => (
            <li key={p.id}>
              <h4>{hu ? (p.titleHu ?? p.title) : p.title}</h4>
              <p>{hu ? (p.descriptionHu ?? p.description) : p.description}</p>
              <button
                onClick={() =>
                  start(
                    p.exerciseIds.map((id) => subject.exercises.find((e) => e.id === id)!),
                    p.id,
                  )
                }
              >
                {t(
                  `Start ${p.exerciseIds.length}-question paper`,
                  `${p.exerciseIds.length} kérdéses vizsga indítása`,
                )}
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>{t('Practise one task', 'Egyéni feladatgyakorlás')}</h3>
        <div className="av-filters">
          <label>
            {t('Topic', 'Témakör')}
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="all">{t('All topics', 'Minden témakör')}</option>
              {[...new Set(subject.exercises.map((e) => e.topic))].map((topicName) => (
                <option key={topicName} value={topicName}>
                  {hu
                    ? (subject.exercises.find((q) => q.topic === topicName)?.hu?.topic ?? topicName)
                    : topicName}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('Search questions', 'Keresés a kérdések között')}
            <input value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </div>
        {progress.error &&
          (hu ? (
            <p role="alert">A művelet nem sikerült. Ellenőrizd a kapcsolatot és próbáld újra.</p>
          ) : (
            <ErrorBox error={progress.error} />
          ))}
        <ul className="av-task-list">
          {filtered.map((q) => {
            const p = completed(q.id)
            return (
              <li key={q.id}>
                <button onClick={() => start([q])}>{questionText(q, hu).title}</button>
                <span>{questionText(q, hu).topic}</span>
                <span>
                  {p
                    ? `${t('Completed · Best', 'Kész · Legjobb')} ${p.bestEarned}/${p.possible}`
                    : t('Not yet attempted', 'Még nem próbáltad')}
                </span>
              </li>
            )
          })}
        </ul>
        {!filtered.length && <p>{t('No matching tasks.', 'Nincs ilyen feladat.')}</p>}
      </section>
      <section>
        <h3>{t('Your recent practice', 'Korábbi próbálkozásaid')}</h3>
        <p>
          {t('Points accumulated', 'Összegyűjtött pontok')}: {progress.data?.total.earned ?? 0} /{' '}
          {progress.data?.total.possible ?? 0} {t('across', '·')}{' '}
          {progress.data?.total.attempts ?? 0} {t('submissions.', 'beadásból.')}
        </p>
        {!!historyError &&
          (hu ? (
            <p role="alert">A művelet nem sikerült. Ellenőrizd a kapcsolatot és próbáld újra.</p>
          ) : (
            <ErrorBox error={historyError} />
          ))}
        <ul>
          {progress.data?.recent.map((r) => (
            <li key={r.id}>
              <button disabled={historyBusy} onClick={() => void openHistory(r.id)}>
                {attemptDate(r.createdAt ?? r.created_at, hu)} ·{' '}
                {hu ? (r.mode === 'MOCK' ? 'Próbavizsga' : 'Gyakorlás') : r.mode} · {r.earned}/
                {r.possible}
              </button>
            </li>
          ))}
        </ul>
        {progress.data?.recent.length === 0 && (
          <p>{t('No saved attempts yet.', 'Még nincs mentett próbálkozásod.')}</p>
        )}
      </section>
    </div>
  )
}
