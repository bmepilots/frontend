// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import { ChemistryRetake } from './ChemistryRetake'
import { formulaBook } from './retake-formula-data'
import { guides } from './retake-guides'
import { TaskFormula } from './RetakeFormulas'
import katex from 'katex'
import { retakeAnswer, retakeDate } from './retake'
import type { Attempt, Exercise, Subject } from './types'

vi.mock('../../shared/api/client', () => ({ api: vi.fn() }))
const task: Exercise = {
  id: 'retake-1',
  title: 'Metallic bonding',
  topic: 'Materials',
  difficulty: 'Developing',
  prompt: 'Which bond conducts?',
  hint: 'English hint',
  circuit: null,
  constants: {},
  source: { origin: 'observed', reference: 'L2 p4' },
  fields: [
    {
      id: 'choice',
      label: 'Choose one answer',
      kind: 'choice',
      unit: '',
      points: 2,
      options: ['Metallic', 'Ionic', 'Covalent', 'Secondary'],
    },
  ],
  hu: {
    title: 'Fémes kötés',
    topic: 'Anyagszerkezet',
    prompt: 'Melyik kötés vezet?',
    hint: 'Magyar segítség',
    fields: [
      {
        id: 'choice',
        label: 'Válassz egy választ',
        options: ['Fémes', 'Ionos', 'Kovalens', 'Másodlagos'],
      },
    ],
  },
}
const subject: Subject = {
  id: 'chemistry',
  title: 'Retake',
  version: 'retake-test',
  lessons: [],
  exercises: [
    task,
    {
      ...task,
      id: 'retake-2',
      title: 'Next question',
      hu: { ...task.hu!, title: 'Következő kérdés' },
    },
  ],
  papers: [
    {
      id: 'paper',
      title: 'Mock A',
      titleHu: 'Próba A',
      description: 'Paper description',
      descriptionHu: 'Leírás',
      exerciseIds: ['retake-1', 'retake-2'],
    },
  ],
  retakeGuide: [],
}
let fail = false
let posted: Attempt[] = []
beforeEach(() => {
  fail = false
  posted = []
  vi.mocked(api)
    .mockReset()
    .mockImplementation(async (path, options) => {
      if (path.startsWith('/study/progress'))
        return {
          total: { attempts: 1, earned: -1, possible: 2 },
          recent: [],
          exercises: [{ exerciseId: 'retake-1', attempts: 1, bestEarned: -1, possible: 2 }],
        }
      if (path === '/study/attempts') {
        const body = options!.body as Attempt
        posted.push(body)
        if (fail) throw new Error('offline')
        return {
          id: 'saved',
          earned: 2,
          possible: 2,
          exercises: [
            {
              exerciseId: 'retake-1',
              earned: 2,
              possible: 2,
              question: task,
              steps: ['Explanation'],
              stepsHu: ['Magyarázat'],
              fields: [
                {
                  id: 'choice',
                  answer: body.submissions[0].answers.choice,
                  correct: true,
                  expected: 'Metallic',
                  explanation: 'Mobile electrons',
                  explanationHu: 'Mozgékony elektronok',
                  points: 2,
                  awarded: 2,
                },
              ],
            },
          ],
        }
      }
      throw new Error(path)
    })
})
afterEach(cleanup)
it('explains every formula family and renders unique bilingual symbol rows with safe math', () => {
  expect(Object.keys(guides).sort()).toEqual(Object.keys(formulaBook(true)).sort())
  for (const guide of Object.values(guides)) {
    expect(guide.hu).not.toEqual(guide.en)
    expect(guide.symbols.length).toBeGreaterThanOrEqual(3)
    expect(new Set(guide.symbols.map(([symbol]) => symbol)).size).toBe(guide.symbols.length)
    for (const [symbol, unit, en, hu] of guide.symbols) {
      expect(unit && en && hu).toBeTruthy()
      expect(
        katex.renderToString(symbol, { strict: 'error', trust: false, throwOnError: true }),
      ).toContain('<math')
    }
  }
})

it('shows the method and symbol table directly during review, including Hungarian units', () => {
  const lime: Exercise = {
    ...task,
    fields: [{ id: 'dose', label: 'Dose', kind: 'numeric', unit: 'g/m³', options: [], points: 2 }],
    visual: { kind: 'lime', title: 'Dose', caption: '', values: {}, samples: [], charts: [] },
  }
  const view = render(<TaskFormula task={lime} hu={false} review />)
  expect(screen.getByRole('heading', { name: 'Why this formula works' })).toBeTruthy()
  expect(screen.getByRole('table', { name: 'Symbols and units' }).closest('details')).toBeNull()
  view.rerender(<TaskFormula task={lime} hu review />)
  expect(screen.getByRole('table', { name: 'Jelölések és mértékegységek' })).toBeTruthy()
  expect(screen.getByText('m³/nap')).toBeTruthy()
  expect(screen.getByText('A napi tiszta CaO tömege')).toBeTruthy()
  expect(view.container.querySelector('.study-math-fallback')).toBeNull()
})
it('typesets every reference formula in both languages under the production limits', () => {
  for (const hu of [true, false]) {
    for (const item of Object.values(formulaBook(hu))) {
      for (const tex of item.equations) {
        expect(
          katex.renderToString(tex, {
            displayMode: true,
            strict: 'error',
            trust: false,
            maxExpand: 200,
            maxSize: 20,
          }),
        ).toContain('<math')
      }
    }
  }
})

it('links the formula sheet to practice and hides formulas in unsubmitted mocks', async () => {
  const user = userEvent.setup()
  const lime: Exercise = {
    ...task,
    id: 'lime',
    title: 'Quicklime',
    fields: [{ id: 'dose', label: 'Dose', kind: 'numeric', unit: 'g/m³', options: [], points: 2 }],
    visual: { kind: 'lime', title: 'Dose', caption: '', values: {}, samples: [], charts: [] },
  }
  show({
    ...subject,
    exercises: [lime],
    papers: [{ ...subject.papers![0], exerciseIds: ['lime'] }],
  })
  await user.click(screen.getByRole('button', { name: 'Formula sheet' }))
  await user.type(screen.getByRole('searchbox'), 'mész')
  expect(screen.getByRole('heading', { name: 'Lime dose and purity' })).toBeTruthy()
  await user.click(screen.getByText(/Related exercises/))
  await user.click(screen.getByRole('button', { name: /Quicklime/ }))
  const details = screen.getByText(/Formula and units/).closest('details')!
  expect(details.open).toBe(false)
  await user.click(screen.getByText(/Formula and units/))
  expect(details.querySelector('math')).toBeTruthy()
  expect(screen.getByRole('table', { name: 'Symbols and units' })).toBeTruthy()
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  await user.click(screen.getByRole('button', { name: 'Exit attempt' }))
  confirm.mockRestore()
  await user.click(screen.getByRole('button', { name: 'Mock exams' }))
  await user.click(screen.getByRole('button', { name: 'Start paper' }))
  expect(screen.queryByText(/Formula and units/)).toBeNull()
  expect(screen.queryByText('Why this formula works')).toBeNull()
  expect(screen.queryByText('Symbols and units')).toBeNull()
  expect(screen.queryByText('Reasoning map')).toBeNull()
})
function show(bank = subject, calculationsFirst = false) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ChemistryRetake
        subject={bank}
        initialSection={calculationsFirst ? 'calculations' : 'guide'}
      />
    </QueryClientProvider>,
  )
}

it('opens calculation practice, filters lecture tasks and preserves a signed answer across languages', async () => {
  const user = userEvent.setup()
  const numerical: Exercise = {
    ...task,
    id: 'enthalpy',
    title: 'Reaction enthalpy',
    topic: 'Calculations',
    source: { origin: 'lecture', reference: 'L3 · 25' },
    fields: [
      { id: 'energy', kind: 'numeric', unit: 'kJ/mol', label: 'Enthalpy', points: 6, options: [] },
    ],
    hu: {
      ...task.hu!,
      title: 'Reakcióentalpia',
      fields: [{ id: 'energy', label: 'Entalpia', options: [] }],
    },
  }
  show(
    {
      ...subject,
      exercises: [
        task,
        numerical,
        {
          ...numerical,
          id: 'extra',
          title: 'Extra',
          source: { origin: 'extension', reference: 'L1' },
        },
      ],
    },
    true,
  )
  expect(screen.queryByRole('button', { name: /Metallic bonding/ })).toBeNull()
  await user.selectOptions(screen.getByRole('combobox'), 'lecture')
  expect(screen.queryByRole('button', { name: /Extra practice/ })).toBeNull()
  await user.click(screen.getByRole('button', { name: /Reaction enthalpy/ }))
  await user.type(screen.getByRole('textbox'), '-91,0')
  await user.click(screen.getByRole('button', { name: 'Magyar' }))
  expect(screen.getByRole<HTMLInputElement>('textbox', { name: /Entalpia/ }).value).toBe('-91,0')
  await user.click(screen.getByRole('button', { name: 'Beadás és kiértékelés' }))
  await screen.findByRole('button', { name: 'Következő feladat' })
  expect(posted[0].submissions).toEqual([{ exerciseId: 'enthalpy', answers: { energy: '-91,0' } }])
  await user.click(screen.getByRole('button', { name: 'Következő feladat' }))
  expect(screen.getByRole('heading', { name: 'Reakcióentalpia' })).toBeTruthy()
})

it('keeps canonical answers across language switches, saves in retake scope and advances after grading', async () => {
  const user = userEvent.setup()
  show()
  await user.click(screen.getByRole('button', { name: 'Magyar' }))
  await user.click(screen.getByRole('button', { name: 'Gyakorlás' }))
  await user.click(await screen.findByRole('button', { name: /Fémes kötés/ }))
  await user.click(screen.getByRole('radio', { name: /Fémes/ }))
  await user.click(screen.getByRole('button', { name: 'English' }))
  expect(screen.getByRole<HTMLInputElement>('radio', { name: /Metallic/ }).checked).toBe(true)
  await user.click(screen.getByRole('button', { name: 'Magyar' }))
  await user.click(screen.getByRole('button', { name: 'Beadás és kiértékelés' }))
  expect(await screen.findByText('Mozgékony elektronok')).toBeTruthy()
  expect(posted[0]).toMatchObject({
    subjectId: 'chemistry',
    midtermId: '2',
    mode: 'PRACTICE',
    submissions: [{ exerciseId: 'retake-1', answers: { choice: 'Metallic' } }],
  })
  await user.click(screen.getByRole('button', { name: 'Következő feladat' }))
  expect(screen.getByRole('heading', { name: 'Következő kérdés' })).toBeTruthy()
  expect(screen.queryByText('Mozgékony elektronok')).toBeNull()
})

it('hides source/hint/solutions in a mock and only submits the whole paper', async () => {
  const user = userEvent.setup()
  show()
  await user.click(screen.getByRole('button', { name: 'Mock exams' }))
  await user.click(screen.getByRole('button', { name: 'Start paper' }))
  expect(screen.queryByText(/L2 p4/)).toBeNull()
  expect(screen.queryByText('Hint')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Submit & evaluate' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Next task' }))
  await user.click(screen.getByRole('button', { name: 'Submit & evaluate' }))
  await waitFor(() => expect(posted).toHaveLength(1))
  expect(posted[0]).toMatchObject({
    mode: 'MOCK',
    paperId: 'paper',
    submissions: [
      { exerciseId: 'retake-1', answers: {} },
      { exerciseId: 'retake-2', answers: {} },
    ],
  })
})

it('shows negative best scores and retries a failed save with the same request and locked answers', async () => {
  const user = userEvent.setup()
  show()
  fail = true
  await user.click(screen.getByRole('button', { name: 'Practice' }))
  expect(await screen.findByText(/Completed · Best: -1\/2/)).toBeTruthy()
  await user.click(screen.getByRole('button', { name: /Metallic bonding/ }))
  await user.click(screen.getByRole('radio', { name: /Metallic/ }))
  await user.click(screen.getByRole('button', { name: 'Submit & evaluate' }))
  await screen.findByRole('alert')
  expect(
    screen.getByRole<HTMLInputElement>('radio', { name: /Metallic/ }).closest('fieldset')?.disabled,
  ).toBe(true)
  fail = false
  await user.click(screen.getByRole('button', { name: 'Retry saving the same answers' }))
  await screen.findByRole('heading', { name: 'Your result: 2/2' })
  expect(posted[1]).toEqual(posted[0])
})

it('formats translated answers and historical UTC dates without Invalid Date', () => {
  expect(retakeAnswer(task, 'choice', 'Metallic', true)).toBe('Fémes')
  expect(retakeDate('2026-12-12 10:00:00', true)).toContain('11:00')
  expect(retakeDate('bad', true)).toBe('Nincs dátum')
  expect(retakeDate(undefined, false)).toBe('Date unavailable')
})
