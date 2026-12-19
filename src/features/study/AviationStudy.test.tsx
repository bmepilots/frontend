// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import { AviationStudy, type ReadingState } from './AviationStudy'
import { AviationDiagram } from './AviationDiagram'
import { nextReview } from './aviation-review'
import type { Attempt, Exercise, LearningModule, Subject } from './types'

vi.mock('../../shared/api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../shared/api/client')>()),
  api: vi.fn(),
}))
const task: Exercise = {
  id: 'q1',
  hu: {
    title: 'Első kérdés',
    topic: 'Nyomás',
    prompt: 'Melyik a helyes válasz?',
    hint: 'Mi a viszonyítási alap?',
    fields: [
      {
        id: 'answer',
        label: 'Válassz egyet',
        options: ['Első', 'Második', 'Harmadik', 'Negyedik'],
      },
    ],
  },
  title: 'Original question 1',
  topic: 'Pressure',
  difficulty: 'Source',
  prompt: 'Original wording?',
  hint: 'Identify the reference.',
  circuit: null,
  constants: {},
  fields: [
    {
      id: 'answer',
      label: 'Choose one answer',
      kind: 'choice',
      unit: '',
      options: ['First', 'Second', 'Third', 'Fourth'],
    },
  ],
  source: { origin: 'observed', reference: 'source.pdf p1' },
}
const section: LearningModule['sections'][number] = {
  title: 'First learning page',
  paragraphs: ['First page content.'],
  formula: '',
  formulaTex: 'L=mg',
  diagram: 'turn',
  recall: 'Explain the lift balance.',
  modelAnswer: 'Vertical lift supports weight.',
  checkId: null,
  exerciseIds: ['q1'],
  check: {
    kind: 'numeric',
    prompt: 'Two times three?',
    options: [],
    answer: '6',
    explanation: 'Multiplication gives six.',
  },
}
const subject: Subject = {
  id: 'basics-of-aviation-and-meteorology',
  title: 'Aviation',
  version: 'test',
  lessons: [],
  exercises: [task, { ...task, id: 'q2', title: 'Original question 2' }],
  papers: [
    { id: 'paper', title: 'Source mock', description: 'Original set', exerciseIds: ['q1', 'q2'] },
  ],
  modules: [
    {
      id: 'chapter',
      title: 'Foundations',
      titleHu: 'Alapok',
      sectionsHu: [
        {
          ...section,
          title: 'Első oldal',
          paragraphs: ['Tartalom.'],
          check: { ...section.check!, prompt: 'Kétszer három?', explanation: 'Az eredmény hat.' },
        },
        section,
      ],
      minutes: 15,
      source: 'lecture.pdf',
      overview: 'Learn',
      sections: [
        section,
        { ...section, title: 'Second learning page', paragraphs: ['Second page content.'] },
      ],
      worked: { prompt: 'Try', walkthrough: [] },
      takeaways: [],
    },
  ],
}
let state: ReadingState
let posted: Attempt[]
let fail = false
beforeEach(() => {
  localStorage.removeItem('aviation.language')
  state = { subjectId: subject.id, version: 0, location: '', pages: {} }
  posted = []
  fail = false
  vi.mocked(api)
    .mockReset()
    .mockImplementation(async (path, options) => {
      if (path.startsWith('/study/reading')) {
        if (options?.method === 'PUT') {
          if (fail) throw new Error('conflicting saved state')
          state = { ...(options.body as ReadingState), version: state.version + 1 }
        }
        return structuredClone(state)
      }
      if (path.startsWith('/study/progress'))
        return {
          total: { attempts: 1, earned: 1, possible: 1 },
          exercises: [{ exerciseId: 'q1', attempts: 1, bestEarned: 1, possible: 1 }],
          recent: [
            {
              id: 'old',
              mode: 'PRACTICE',
              earned: 1,
              possible: 1,
              createdAt: '2026-12-12T10:00:00Z',
            },
          ],
        }
      if (path === '/study/attempts') {
        const b = options!.body as Attempt
        posted.push(b)
        return {
          id: 'saved',
          earned: 1,
          possible: b.submissions.length,
          exercises: b.submissions.map((s) => ({
            exerciseId: s.exerciseId,
            question: subject.exercises.find((q) => q.id === s.exerciseId),
            earned: s.answers.answer === 'First' ? 1 : 0,
            possible: 1,
            fields: [
              {
                id: 'answer',
                answer: s.answers.answer ?? '',
                expected: 'First',
                correct: s.answers.answer === 'First',
                points: 1,
              },
            ],
            steps: ['Private worked explanation.'],
            stepsHu: ['Részletes megoldás.'],
          })),
        }
      }
      throw new Error(path)
    })
})
afterEach(cleanup)
function show() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <AviationStudy subject={subject} />
    </QueryClientProvider>,
  )
}

it('shows one page, gates models, grades a checkpoint and saves navigation with a private note', async () => {
  const u = userEvent.setup()
  show()
  await screen.findByRole('heading', { name: 'First learning page' })
  expect(screen.queryByText('Second page content.')).toBeNull()
  expect(screen.queryByText('Vertical lift supports weight.')).toBeNull()
  await u.type(screen.getByLabelText('Two times three?'), '5')
  await u.click(screen.getByRole('button', { name: 'Check reasoning' }))
  expect(screen.getByText('Revisit this step.')).toBeTruthy()
  await u.click(screen.getByRole('button', { name: 'Compare with model answer' }))
  expect(screen.getByText('Vertical lift supports weight.')).toBeTruthy()
  await u.click(screen.getByText('Private notes'))
  await u.type(screen.getByLabelText('Your note for this page'), 'Remember the reference')
  await u.click(screen.getByRole('button', { name: 'Next page' }))
  await screen.findByRole('heading', { name: 'Second learning page' })
  expect(state.location).toBe('chapter/1')
  expect(state.pages['chapter/0'].note).toBe('Remember the reference')
  await u.click(screen.getByRole('button', { name: 'Previous page' }))
  await screen.findByRole('heading', { name: 'First learning page' })
  expect((screen.getByLabelText('Your note for this page') as HTMLTextAreaElement).value).toBe(
    'Remember the reference',
  )
})

it('does not navigate on failed save and retains the unsaved note for retry', async () => {
  const u = userEvent.setup()
  show()
  await screen.findByRole('heading', { name: 'First learning page' })
  await u.click(screen.getByText('Private notes'))
  await u.type(screen.getByLabelText('Your note for this page'), 'Keep me')
  fail = true
  await u.click(screen.getByRole('button', { name: 'Next page' }))
  await screen.findByText('conflicting saved state')
  expect(screen.getByRole('heading', { name: 'First learning page' })).toBeTruthy()
  expect((screen.getByLabelText('Your note for this page') as HTMLTextAreaElement).value).toBe(
    'Keep me',
  )
  fail = false
  await u.click(screen.getByRole('button', { name: 'Retry save' }))
  await waitFor(() => expect(state.pages['chapter/0'].note).toBe('Keep me'))
})

it('persists bookmarks and spaced review, with a bounded reset for weak pages', async () => {
  const u = userEvent.setup()
  show()
  await screen.findByRole('heading', { name: 'First learning page' })
  await u.click(screen.getByRole('button', { name: 'Bookmark page' }))
  await screen.findByRole('button', { name: 'Remove bookmark' })
  await u.click(screen.getByRole('button', { name: 'Understood — mark completed' }))
  await waitFor(() => expect(state.pages['chapter/0'].completed).toBe(true))
  expect(state.pages['chapter/0'].bookmarked).toBe(true)
  expect(state.pages['chapter/0'].due).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  expect(nextReview(5, true, new Date('2026-12-12T12:00:00Z'))).toEqual({
    reviewStage: 5,
    due: '2027-01-11',
  })
  expect(nextReview(4, false, new Date('2026-12-12T12:00:00Z'))).toEqual({
    reviewStage: 0,
    due: '2026-12-13',
  })
})

it('keeps answers while navigating a mock and submits the full original ordered set including blanks', async () => {
  const u = userEvent.setup()
  show()
  await screen.findByRole('heading', { name: 'First learning page' })
  await u.click(screen.getByRole('button', { name: 'Exam preparation' }))
  await u.click(screen.getByRole('button', { name: 'Start 2-question paper' }))
  expect(screen.queryByText('Private worked explanation.')).toBeNull()
  await u.click(screen.getByRole('radio', { name: 'First' }))
  await u.click(screen.getByRole('button', { name: 'Next question' }))
  await u.click(screen.getByRole('button', { name: 'Previous question' }))
  expect((screen.getByRole('radio', { name: 'First' }) as HTMLInputElement).checked).toBe(true)
  await u.click(screen.getByRole('button', { name: 'Submit whole paper' }))
  await screen.findByRole('heading', { name: 'Your review · 1/2' })
  expect(posted[0].submissions).toEqual([
    { exerciseId: 'q1', answers: { answer: 'First' } },
    { exerciseId: 'q2', answers: {} },
  ])
  expect(posted[0].paperId).toBe('paper')
})

it('shows completion and valid history dates and advances to the next task after practice', async () => {
  const u = userEvent.setup()
  show()
  await screen.findByRole('heading', { name: 'First learning page' })
  await u.click(screen.getByRole('button', { name: 'Exam preparation' }))
  await screen.findByText('Completed · Best 1/1')
  expect(screen.queryByText(/Invalid Date/)).toBeNull()
  expect(screen.getByText(/12\/12\/2026/)).toBeTruthy()
  await u.click(screen.getByRole('button', { name: 'Original question 1' }))
  await u.click(screen.getByRole('button', { name: 'Check answer' }))
  await screen.findByRole('button', { name: 'Next Task' })
  await u.click(screen.getByRole('button', { name: 'Next Task' }))
  expect(screen.getByRole('heading', { name: 'Original question 2' })).toBeTruthy()
})

it('updates the interactive load-factor diagram from bank angle', async () => {
  render(<AviationDiagram kind="turn" />)
  const slider = screen.getByRole('slider')
  fireEvent.change(slider, { target: { value: '60' } })
  expect(screen.getByText(/n = 2.00/)).toBeTruthy()
})

it('keeps unsaved notes and checkpoint input across language changes and remembers the selection', async () => {
  const u = userEvent.setup()
  const page = show()
  await screen.findByRole('heading', { name: 'First learning page' })
  await u.type(screen.getByLabelText('Two times three?'), '6')
  await u.click(screen.getByText('Private notes'))
  await u.type(screen.getByLabelText('Your note for this page'), 'My own note')
  await u.click(screen.getByRole('button', { name: 'Magyar' }))
  expect(screen.getByRole('heading', { name: 'Első oldal' })).toBeTruthy()
  expect((screen.getByLabelText('Jegyzeted ehhez az oldalhoz') as HTMLTextAreaElement).value).toBe(
    'My own note',
  )
  expect((screen.getByLabelText('Kétszer három?') as HTMLInputElement).value).toBe('6')
  await u.click(screen.getByRole('button', { name: 'Válasz ellenőrzése' }))
  expect(screen.getByText('Helyes.')).toBeTruthy()
  page.unmount()
  show()
  await screen.findByRole('heading', { name: 'Első oldal' })
})

it('localizes a mock and graded review while submitting the original answer in either language', async () => {
  const u = userEvent.setup()
  show()
  await screen.findByRole('heading', { name: 'First learning page' })
  const press = async (name: string) => u.click(screen.getByRole('button', { name }))
  await press('Magyar')
  await press('Vizsgafelkészítő')
  await press('2 kérdéses vizsga indítása')
  expect(screen.queryByText('Részletes megoldás.')).toBeNull()
  await u.click(screen.getByRole('radio', { name: 'Első' }))
  await press('English')
  expect((screen.getByRole('radio', { name: 'First' }) as HTMLInputElement).checked).toBe(true)
  await press('Magyar')
  await press('Teljes feladatsor beadása')
  await screen.findByRole('heading', { name: 'Kiértékelés · 1/2' })
  expect(posted[0].submissions[0]).toEqual({ exerciseId: 'q1', answers: { answer: 'First' } })
  expect(screen.getAllByText('Részletes megoldás.')).toHaveLength(2)
  expect(screen.queryByText('Private worked explanation.')).toBeNull()
  await press('English')
  expect(screen.getAllByText('Private worked explanation.')).toHaveLength(2)
})
