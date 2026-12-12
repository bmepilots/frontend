// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import { ChemistryRetake } from './ChemistryRetake'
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
function show() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ChemistryRetake subject={subject} />
    </QueryClientProvider>,
  )
}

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
