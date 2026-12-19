export interface Circuit {
  nodes: { id: string; x: number; y: number }[]
  parts: { id: string; kind: string; from: string; to: string; value: number; unit: string }[]
}
export interface Exercise {
  id: string
  title: string
  topic: string
  difficulty: string
  prompt: string
  hint: string
  circuit: Circuit | null
  constants: Record<string, number>
  fields: {
    id: string
    label: string
    kind: string
    unit: string
    options: string[]
    points?: number
  }[]
  visual?: StudyVisual | null
  source?: {
    origin: 'observed' | 'original' | 'reconstructed' | 'lecture' | 'extension'
    reference: string
  } | null
  hu?: {
    title: string
    topic: string
    prompt: string
    hint: string
    fields: { id: string; label: string; options: string[] }[]
  } | null
}
export interface StudyChart {
  title: string
  xLabel: string
  yLabel: string
  kind: 'line' | 'step' | 'bars' | 'curve'
  points: {
    x: number
    y: number | null
    field: string | null
    xField: string | null
    slope: number | null
  }[]
}
export interface StudyVisual {
  kind: string
  title: string
  caption: string
  values: Record<string, number>
  samples: number[]
  charts: StudyChart[]
}
export interface MockPaper {
  id: string
  title: string
  description: string
  exerciseIds: string[]
  titleHu?: string
  descriptionHu?: string
}
export interface Midterm {
  id: string
  title: string
  description: string
  subject: Subject
}
export interface Subject {
  id: string
  title: string
  version: string
  lessons: { title: string; formula: string; text: string; trap: string }[]
  exercises: Exercise[]
  papers?: MockPaper[]
  midterms?: Midterm[]
  modules?: LearningModule[]
  mockCalculationIds?: string[]
  retakeGuide?: { title: string; titleHu: string; text: string; textHu: string; formula: string }[]
}
export interface LearningModule {
  id: string
  title: string
  titleHu?: string | null
  sectionsHu?: LearningModule['sections'] | null
  minutes: number
  source: string
  overview: string
  sections: {
    title: string
    paragraphs: string[]
    formula: string
    formulaTex?: string | null
    exerciseIds?: string[] | null
    diagram: string | null
    recall: string
    modelAnswer: string
    checkId: string | null
    check?: {
      kind: string
      prompt: string
      options: string[]
      answer: string
      explanation: string
    } | null
  }[]
  worked: { prompt: string; walkthrough: string[] }
  takeaways: string[]
  practiceIds?: string[] | null
}
export interface Result {
  id: string
  earned: number
  possible: number
  exercises: {
    exerciseId: string
    earned: number
    possible: number
    fields: {
      id: string
      answer: string
      correct: boolean
      expected: string
      explanation: string
      points?: number
      explanationHu?: string | null
      awarded?: number
    }[]
    steps: string[]
    question: Exercise
    stepsHu?: string[] | null
  }[]
}
export interface Progress {
  total: { attempts: number; earned: number; possible: number }
  exercises: {
    exerciseId: string
    attempts: number
    bestEarned: number
    possible: number
    lastAttemptAt?: string
  }[]
  recent: {
    id: string
    mode: string
    earned: number
    possible: number
    createdAt?: string
    created_at?: string | number
  }[]
}
export interface Attempt {
  requestId: string
  subjectId: string
  version: string
  mode: 'PRACTICE' | 'MOCK'
  midtermId?: string
  paperId?: string
  submissions: { exerciseId: string; answers: Record<string, string> }[]
}
export function mockQuestions(exercises: Exercise[]) {
  const pick = (topic: string, count: number) => {
    const pool = exercises.filter((e) => e.topic === topic)
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    return pool.slice(0, count)
  }
  return [
    ...pick('Theory', 3),
    ...pick('Resistance', 1),
    ...pick('Equations', 1),
    ...pick('Superposition', 1),
  ]
}
