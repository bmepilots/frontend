// @vitest-environment jsdom
import { useState } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { api } from '../../shared/api/client'
import { StudyPage } from './StudyPage'
import { StudyField } from './StudyField'
import { ChemistryVisual } from './ChemistryVisual'
import { ChemistryLearn } from './ChemistryLearn'
import { chemistryMock } from './chemistry'
import { hasStudyAnswer } from './answer-format'
import type { Attempt, Exercise, Subject } from './types'
vi.mock('../../shared/api/client', async (original) => ({
  ...(await original<typeof import('../../shared/api/client')>()),
  api: vi.fn(),
}))

const base: Exercise = {
  id: 'check',
  title: 'Build the sequence',
  topic: 'Topic 1',
  difficulty: 'Developing',
  prompt: 'Put the steps in order.',
  hint: 'Start at the source.',
  circuit: null,
  constants: {},
  fields: [
    {
      id: 'order',
      label: 'Treatment order',
      kind: 'sequence',
      unit: '',
      options: ['Filter', 'Settle', 'Disinfect'],
    },
  ],
}
const subject: Subject = {
  id: 'chemistry',
  title: 'Chemistry',
  version: 'test-v1',
  lessons: [],
  modules: Array.from({ length: 12 }, (_, i) => ({
    id: `lecture-${i + 1}`,
    title: `Topic ${i + 1}`,
    minutes: 10,
    source: `Lecture ${i + 1}`,
    overview: 'Understand the process.',
    sections: [
      {
        title: 'From cause to effect',
        paragraphs: ['A short original explanation.'],
        formula: 'Q = It',
        diagram: null,
        recall: 'Why does the process change?',
        modelAnswer: 'Explain the cause, not just the observation.',
        checkId: i === 0 ? 'check' : null,
      },
    ],
    worked: { prompt: 'Use 2 A for 3 s.', walkthrough: ['Charge is 6 C.'] },
    takeaways: ['Keep units consistent.'],
  })),
  exercises: [
    base,
    ...Array.from({ length: 12 }, (_, n) =>
      Array.from({ length: 2 }, (_, i) => ({
        ...base,
        id: `chem-theory-${n + 1}-${i + 1}`,
        title: `Question ${n + 1}-${i + 1}`,
        topic: `Topic ${n + 1}`,
        fields: [
          {
            id: 'answer',
            label: 'Choose the best explanation',
            kind: 'choice',
            unit: '',
            options: ['First', 'Second'],
          },
        ],
      })),
    ).flat(),
    {
      ...base,
      id: 'chem-calc-3-one',
      title: 'Calculate the heat',
      fields: [{ id: 'value', label: 'Heat', kind: 'numeric', unit: 'J', options: [] }],
    },
  ],
  mockCalculationIds: ['chem-calc-3-one'],
}
const publicSubject = {
  ...subject,
  midterms: [{ id: '1', title: 'Chemistry midterm', description: 'Twelve lectures', subject }],
}
let fail = false
beforeEach(() => {
  fail = false
  vi.mocked(api)
    .mockReset()
    .mockImplementation(async (path, options) => {
      if (path === '/study/subjects') return [publicSubject]
      if (path === '/study/progress?subjectId=chemistry&midtermId=1')
        return { total: { attempts: 0, earned: 0, possible: 0 }, recent: [], exercises: [] }
      if (path === '/study/attempts') {
        if (fail) throw new Error('Connection interrupted')
        const body = options?.body as Attempt
        return {
          id: 'saved',
          earned: 0,
          possible: body.submissions.length,
          exercises: body.submissions.map((s) => ({
            exerciseId: s.exerciseId,
            earned: 0,
            possible: 1,
            question: subject.exercises.find((e) => e.id === s.exerciseId),
            fields: [
              {
                id: 'order',
                answer: s.answers.order ?? '',
                correct: false,
                expected: 'Settle > Filter > Disinfect',
                explanation: 'Remove particles before final disinfection.',
              },
            ],
            steps: ['Settle, then filter, then disinfect.'],
          })),
        }
      }
      throw new Error(`Unexpected path: ${path}`)
    })
})
afterEach(cleanup)
function mount(topic = 'all') {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={[`/study?subject=chemistry&midterm=1&topic=${topic}`]}>
        <StudyPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

it('keeps ABCD practice separate and continues within its set after evaluation', async () => {
  const additions = [1, 2].map((n) => ({
    ...base,
    id: `chem-abcd-1-${n}`,
    title: `ABCD scenario ${n}`,
    fields: [
      {
        id: 'answer',
        label: 'Choose a cause',
        kind: 'choice',
        unit: '',
        options: ['Cause one', 'Cause two', 'Cause three', 'Cause four'],
      },
    ],
  }))
  subject.exercises.push(...additions)
  try {
    mount()
    await userEvent.click(await screen.findByRole('button', { name: 'ABCD practice' }))
    expect(screen.getByText('0/2 tasks completed · 0/2 points collected')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Calculate the heat' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Start ABCD practice' }))
    expect(screen.getAllByRole('radio')).toHaveLength(4)
    await userEvent.click(screen.getByRole('radio', { name: 'Cause one' }))
    await userEvent.click(screen.getByRole('button', { name: 'Check answers' }))
    await screen.findByText('ATTEMPT SAVED')
    await userEvent.click(screen.getByRole('button', { name: /Next Task/i }))
    expect(screen.getByRole('heading', { name: 'ABCD scenario 2' })).toBeTruthy()
  } finally {
    subject.exercises.splice(-2)
  }
})

it('creates both mock sizes with all 12 topics, unique questions and one eligible final calculation', () => {
  for (let i = 0; i < 30; i++)
    for (const count of [15, 20] as const) {
      const paper = chemistryMock(subject, count)
      expect(paper).toHaveLength(count + 1)
      expect(new Set(paper.map((e) => e.id)).size).toBe(count + 1)
      expect(new Set(paper.slice(0, -1).map((e) => e.topic)).size).toBe(12)
      expect(paper.at(-1)?.id).toBe('chem-calc-3-one')
      expect(paper.slice(0, -1).every((e) => e.fields[0].kind === 'choice')).toBe(true)
    }
  expect(() => chemistryMock({ ...subject, mockCalculationIds: [] }, 15)).toThrow(/complete mock/)
})

it('uses chemistry progress scope and opens a lesson with a gated self-explanation', async () => {
  mount('Topic%201')
  await screen.findByRole('heading', { name: 'From cause to effect' })
  expect(vi.mocked(api).mock.calls.some(([p]) => p === '/study/progress')).toBe(false)
  const reveal = screen.getByRole('button', { name: 'Compare reasoning' }) as HTMLButtonElement
  expect(reveal.disabled).toBe(true)
  expect(screen.queryByText('Explain the cause, not just the observation.')).toBeNull()
  fireEvent.change(screen.getByRole('textbox', { name: /Why does the process change/ }), {
    target: { value: 'Because the conditions change.' },
  })
  await userEvent.click(reveal)
  expect(screen.getByText('Explain the cause, not just the observation.')).toBeTruthy()
  expect(screen.getByText(/not automatically graded or saved/)).toBeTruthy()
})

it('saves an ordered checkpoint and retries exactly the same request after failure', async () => {
  mount('Topic%201')
  fail = true
  const check = await screen.findByRole('region', { name: 'Checkpoint: Build the sequence' })
  await userEvent.click(within(check).getByRole('button', { name: 'Settle' }))
  await userEvent.click(within(check).getByRole('button', { name: 'Filter' }))
  await userEvent.click(within(check).getByRole('button', { name: 'Disinfect' }))
  await userEvent.click(within(check).getByRole('button', { name: 'Check checkpoint' }))
  await screen.findByText('Connection interrupted')
  const first = vi.mocked(api).mock.calls.find(([p]) => p === '/study/attempts')![1]!
    .body as Attempt
  expect(first.subjectId).toBe('chemistry')
  expect(first.submissions[0].answers.order).toBe('Settle > Filter > Disinfect')
  fail = false
  await userEvent.click(screen.getByRole('button', { name: 'Retry this checkpoint' }))
  await screen.findByText('Saved · 0/1 points')
  const bodies = vi
    .mocked(api)
    .mock.calls.filter(([p]) => p === '/study/attempts')
    .map(([, o]) => o?.body)
  expect(bodies[1]).toEqual(bodies[0])
})

it('embeds numerical tasks, typesets formulas and unlocks source solution steps only after submission', async () => {
  const lessonSubject: Subject = {
    ...subject,
    modules: [
      {
        ...subject.modules![0],
        sections: [
          {
            ...subject.modules![0].sections[0],
            formulaTex: String.raw`Q=\frac{m n F}{M}`,
            checkId: null,
            exerciseIds: ['chem-calc-3-one'],
          },
        ],
        practiceIds: ['check'],
      },
    ],
  }
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <ChemistryLearn subject={lessonSubject} topic="all" />
    </QueryClientProvider>,
  )
  expect(container.querySelector('mfrac')).not.toBeNull()
  expect(screen.getByRole('textbox', { name: /^Heat/ })).toBeTruthy()
  const summary = screen.getByText('1. Build the sequence')
  expect(summary.closest('details')?.open).toBe(false)
  await userEvent.click(summary)
  const source = screen.getByRole('region', { name: 'Checkpoint: Build the sequence' })
  expect(within(source).queryByText('Worked solution')).toBeNull()
  expect(within(source).queryByText('Settle, then filter, then disinfect.')).toBeNull()
  for (const step of ['Settle', 'Filter', 'Disinfect'])
    await userEvent.click(within(source).getByRole('button', { name: step }))
  await userEvent.click(within(source).getByRole('button', { name: 'Check checkpoint' }))
  expect(await within(source).findByText('Settle, then filter, then disinfect.')).toBeTruthy()
  expect(within(source).getByRole('heading', { name: 'Worked solution' })).toBeTruthy()
  const body = vi.mocked(api).mock.calls.find(([p]) => p === '/study/attempts')![1]!.body as Attempt
  expect(body.submissions).toHaveLength(1)
  expect(body.submissions[0].exerciseId).toBe('check')
})

it('runs a 20-question theory mock plus a calculation without exposing hints', async () => {
  mount()
  await userEvent.click(await screen.findByRole('button', { name: 'Mock exam' }))
  await userEvent.click(screen.getByRole('radio', { name: '20 theory + 1 calculation' }))
  await userEvent.click(screen.getByRole('button', { name: /Start chemistry mock exam/ }))
  const nav = screen.getByRole('navigation', { name: 'Exam questions' })
  expect(within(nav).getAllByRole('button')).toHaveLength(21)
  expect(screen.queryByText('Need a hint?')).toBeNull()
  await userEvent.click(within(nav).getByRole('button', { name: '21' }))
  fireEvent.change(screen.getByRole('textbox', { name: /^Heat/ }), { target: { value: '123' } })
  await userEvent.click(screen.getByRole('button', { name: 'Finish and evaluate' }))
  await screen.findByText('ATTEMPT SAVED')
  const body = vi.mocked(api).mock.calls.find(([p]) => p === '/study/attempts')![1]!.body as Attempt
  expect(body.mode).toBe('MOCK')
  expect(body.submissions).toHaveLength(21)
  expect(body.submissions.at(-1)?.answers.value).toBe('123')
})

it('supports keyboard-accessible multi-select and undoable sequences without calling a partial sequence complete', async () => {
  function Harness() {
    const [value, setValue] = useState('')
    return (
      <StudyField
        field={base.fields[0]}
        id="steps"
        value={value}
        onChange={setValue}
        disabled={false}
      />
    )
  }
  render(<Harness />)
  await userEvent.click(screen.getByRole('button', { name: 'Filter' }))
  expect(hasStudyAnswer(base.fields[0], 'Filter')).toBe(false)
  await userEvent.click(screen.getByRole('button', { name: 'Undo last step' }))
  expect(screen.getByText('0/3 steps placed')).toBeTruthy()
  cleanup()
  const onChange = vi.fn()
  render(
    <StudyField
      field={{ ...base.fields[0], kind: 'multi', options: ['Ca', 'Na'] }}
      id="multi"
      value="Ca"
      onChange={onChange}
      disabled={false}
    />,
  )
  await userEvent.click(screen.getByRole('checkbox', { name: 'Na' }))
  expect(onChange).toHaveBeenCalledWith('Ca | Na')
})

it('changes the decay exploration and exposes an accessible diagram title', () => {
  render(<ChemistryVisual kind="decay" interactive />)
  expect(screen.getByRole('img', { name: 'Remaining fraction over half-lives' })).toBeTruthy()
  fireEvent.change(screen.getByRole('slider', { name: 'Number of half-lives' }), {
    target: { value: '3' },
  })
  expect(screen.getByText(/3 → 12.5% remains/)).toBeTruthy()
})
