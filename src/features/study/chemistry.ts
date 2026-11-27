import type { Exercise, Subject } from './types'

function shuffled<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function chemistryMock(subject: Subject, count: 15 | 20): Exercise[] {
  const pools = (subject.modules ?? []).map((m) =>
    shuffled(
      subject.exercises.filter((e) => e.topic === m.title && e.id.startsWith('chem-theory-')),
    ),
  )
  const calculation = shuffled(
    subject.exercises.filter((e) => subject.mockCalculationIds?.includes(e.id)),
  )[0]
  if (pools.length !== 12 || pools.some((p) => p.length < 2) || !calculation)
    throw new Error('This chemistry catalog cannot create a complete mock exam. Reload Exam prep.')
  // Every lecture appears once; extra questions come from different lectures.
  const questions = [
    ...pools.map((p) => p[0]),
    ...shuffled(pools)
      .slice(0, count - 12)
      .map((p) => p[1]),
  ]
  return [...shuffled(questions), calculation]
}
