// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { api } from '../../shared/api/client'
import { StudyPage } from './StudyPage'
import { MechanicsVisual } from './MechanicsVisual'
import { plotNumber } from './plot-number'
import type { Attempt, Exercise, Subject } from './types'

vi.mock('../../shared/api/client', async (original) => ({
  ...(await original<typeof import('../../shared/api/client')>()),
  api: vi.fn(),
}))
const tasks: Exercise[] = [
  'Measurements',
  'Statics and beams',
  'Motion and dynamics',
  'Springs and energy',
].map((topic, i) => ({
  id: `m2-${i}`,
  title: `Mechanics task ${i + 1}`,
  topic,
  difficulty: i === 3 ? 'Challenge' : 'Developing',
  prompt: 'Calculate the requested value.',
  hint: 'Use the stated quantities.',
  circuit: null,
  constants: {},
  fields: [
    { id: 'value', label: 'Calculated value', kind: 'numeric', unit: '', options: [], points: 25 },
  ],
}))
const bank: Subject = {
  id: 'basics-of-engineering',
  title: 'Basics of Engineering',
  version: 'mechanics-test',
  lessons: [],
  exercises: tasks,
  papers: [
    {
      id: 'paper-a',
      title: 'Paper A · Sample format',
      description: 'Four weighted tasks.',
      exerciseIds: tasks.map((t) => t.id),
    },
  ],
}
const first: Subject = {
  ...bank,
  version: 'circuits-test',
  exercises: [{ ...tasks[0], id: 'old', title: 'Old circuit exercise', topic: 'Resistance' }],
  papers: [],
}
const root: Subject = {
  ...first,
  midterms: [
    { id: '1', title: 'First midterm', description: 'Circuits', subject: first },
    { id: '2', title: 'Second midterm', description: 'Mechanics', subject: bank },
  ],
}
const empty = { total: { attempts: 0, earned: 0, possible: 0 }, exercises: [], recent: [] }

beforeEach(() => {
  vi.mocked(api)
    .mockReset()
    .mockImplementation(async (path, options) => {
      if (path === '/study/subjects') return [root]
      if (path === '/study/progress') return empty
      if (path.startsWith('/study/progress?'))
        return {
          ...empty,
          exercises: [{ exerciseId: 'm2-0', attempts: 2, bestEarned: 20, possible: 25 }],
        }
      if (path === '/study/attempts') {
        const body = options?.body as Attempt
        return {
          id: 'saved-m2',
          earned: 0,
          possible: body.submissions.length * 25,
          exercises: body.submissions.map((s) => ({
            exerciseId: s.exerciseId,
            earned: 0,
            possible: 25,
            question: tasks.find((t) => t.id === s.exerciseId),
            fields: [
              {
                id: 'value',
                answer: s.answers.value ?? '',
                expected: '2',
                correct: false,
                explanation: 'Worked reason.',
                points: 25,
              },
            ],
            steps: ['Calculate the quantity.'],
          })),
        }
      }
      throw new Error(path)
    })
})
afterEach(cleanup)
function mount(path = '/study?subject=basics-of-engineering&midterm=2&topic=all') {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
        })
      }
    >
      <MemoryRouter initialEntries={[path]}>
        <StudyPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

it('keeps the old midterm selectable and scopes mechanics progress and weighted points', async () => {
  mount('/study?subject=basics-of-engineering')
  expect(await screen.findByRole('link', { name: /First midterm/ })).toBeTruthy()
  await userEvent.click(screen.getByRole('link', { name: /Second midterm/ }))
  await userEvent.click(screen.getByRole('link', { name: /Full midterm review/ }))
  expect(await screen.findByText('1/4 tasks completed · 20/100 points collected')).toBeTruthy()
  expect(
    vi
      .mocked(api)
      .mock.calls.some(
        ([path]) => path === '/study/progress?subjectId=basics-of-engineering&midtermId=2',
      ),
  ).toBe(true)
  await userEvent.selectOptions(screen.getByLabelText('Difficulty'), 'Challenge')
  expect(screen.queryByRole('button', { name: /Mechanics task 1/ })).toBeNull()
  expect(screen.getByRole('button', { name: /Mechanics task 4/ })).toBeTruthy()
  expect(screen.getByText('0/1 tasks completed · 0/25 points collected')).toBeTruthy()
  await userEvent.click(screen.getByRole('link', { name: 'Basics of Engineering' }))
  await userEvent.click(screen.getByRole('link', { name: /First midterm/ }))
  await userEvent.click(screen.getByRole('link', { name: /Full midterm review/ }))
  expect(await screen.findByRole('button', { name: /Old circuit exercise/ })).toBeTruthy()
  expect(screen.queryByRole('button', { name: /Mechanics task/ })).toBeNull()
})

it('submits all four paper tasks with a midterm and paper ID only at the end', async () => {
  mount()
  await userEvent.click(await screen.findByRole('button', { name: 'Mock exam' }))
  await userEvent.click(screen.getByRole('button', { name: 'Start Paper A' }))
  await userEvent.type(screen.getByRole('textbox', { name: /Calculated value/ }), '123')
  expect(screen.queryByRole('button', { name: 'Finish and evaluate' })).toBeNull()
  for (let i = 0; i < 3; i++)
    await userEvent.click(screen.getByRole('button', { name: 'Next question' }))
  expect(vi.mocked(api).mock.calls.filter(([path]) => path === '/study/attempts')).toHaveLength(0)
  await userEvent.click(screen.getByRole('button', { name: 'Finish and evaluate' }))
  await screen.findByText('ATTEMPT SAVED')
  const input = vi.mocked(api).mock.calls.find(([path]) => path === '/study/attempts')?.[1]
    ?.body as Attempt
  expect(input).toMatchObject({
    midtermId: '2',
    paperId: 'paper-a',
    version: 'mechanics-test',
    mode: 'MOCK',
  })
  expect(input.submissions).toHaveLength(4)
  expect(input.submissions[0].answers.value).toBe('123')
  expect(screen.queryByRole('button', { name: 'Next Task' })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('')
})

it('keeps Next Task and practice metadata inside the new bank', async () => {
  mount()
  await userEvent.click(await screen.findByRole('button', { name: /Mechanics task 1/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Check answers' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Next Task' }))
  expect(screen.getByRole('heading', { name: 'Mechanics task 2' })).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: 'Check answers' }))
  await waitFor(() =>
    expect(vi.mocked(api).mock.calls.filter(([path]) => path === '/study/attempts')).toHaveLength(
      2,
    ),
  )
  const inputs = vi
    .mocked(api)
    .mock.calls.filter(([path]) => path === '/study/attempts')
    .map(([, options]) => options?.body as Attempt)
  expect(
    inputs.every((body) => body.midtermId === '2' && !body.paperId && body.mode === 'PRACTICE'),
  ).toBe(true)
})

it('draws learner histogram entries without inventing missing bars or revealing solutions', () => {
  const e: Exercise = {
    ...tasks[0],
    visual: {
      kind: 'histogram',
      title: 'Measured values',
      caption: 'Use your entries.',
      values: {},
      samples: [1, 2, 3],
      charts: [
        {
          title: 'Frequency',
          xLabel: 'Time (s)',
          yLabel: 'Count',
          kind: 'bars',
          points: [
            { x: 0, y: null, field: 'value', xField: null, slope: null },
            { x: 1, y: 0, field: null, xField: null, slope: null },
          ],
        },
      ],
    },
  }
  const view = render(<MechanicsVisual exercise={e} answers={{}} />)
  expect(view.container.querySelectorAll('rect')).toHaveLength(0)
  expect(screen.getByText('Not entered')).toBeTruthy()
  view.rerender(<MechanicsVisual exercise={e} answers={{ value: '3' }} />)
  expect(view.container.querySelectorAll('rect')).toHaveLength(1)
  expect(view.container.querySelector('rect title')?.textContent).toBe('0–1: 3')
  expect(screen.queryByText('Solution')).toBeNull()
  view.rerender(<MechanicsVisual exercise={e} answers={{ value: 'Infinity' }} />)
  expect(view.container.querySelectorAll('rect')).toHaveLength(0)
})

it('parses diagram preview units with the same dimension rules as grading', () => {
  expect(plotNumber('36 km/h', 'm/s')).toBe(10)
  expect(plotNumber('1,5 m/s²', 'm/s2')).toBe(1.5)
  expect(plotNumber('2 kN', 'N')).toBe(2000)
  expect(plotNumber('1.5 m/s', 'm/s2')).toBeNull()
  expect(plotNumber('1+2', '')).toBeNull()
  expect(plotNumber('1 m*m', 'mm')).toBeNull()
  expect(plotNumber('1 m^m', 'mm')).toBeNull()
  expect(plotNumber('1e999', '')).toBeNull()
  expect(plotNumber('', 'N')).toBeNull()
})
