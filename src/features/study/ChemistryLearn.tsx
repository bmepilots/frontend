import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import { ErrorBox } from '../../shared/ui/primitives'
import { ChemistryVisual } from './ChemistryVisual'
import { StudyField } from './StudyField'
import { displayStudyAnswer } from './answer-format'
import { Formula, MathText } from './MathText'
import type { Attempt, Exercise, LearningModule, Progress, Result, Subject } from './types'

function Recall({ prompt, model }: { prompt: string; model: string }) {
  const [answer, setAnswer] = useState('')
  const [revealed, setRevealed] = useState(false)
  return (
    <div className="chem-recall">
      <label>
        <b>Pause & explain</b>
        <span>{prompt}</span>
        <textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          maxLength={1500}
          rows={2}
          placeholder="Explain it in your own words before revealing the model."
        />
      </label>
      <button
        className="button secondary"
        type="button"
        disabled={!answer.trim()}
        onClick={() => setRevealed(!revealed)}
      >
        {revealed ? 'Hide model explanation' : 'Compare reasoning'}
      </button>
      {revealed && (
        <div className="chem-model" role="status">
          <p>
            <MathText>{model}</MathText>
          </p>
          <p className="study-caption">
            Self-check: did you explain the cause as well as the outcome? This written reflection is
            not automatically graded or saved.
          </p>
        </div>
      )}
    </div>
  )
}

function Checkpoint({ exercise, subject }: { exercise: Exercise; subject: Subject }) {
  const client = useQueryClient()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [request, setRequest] = useState<Attempt | null>(null)
  const [confidence, setConfidence] = useState('Not sure yet')
  const save = useMutation({
    mutationFn: (body: Attempt) => api<Result>('/study/attempts', { method: 'POST', body }),
    retry: false,
    onSuccess: () => client.invalidateQueries({ queryKey: ['study', 'progress'] }),
  })
  return (
    <section className="chem-checkpoint" aria-label={`Checkpoint: ${exercise.title}`}>
      <span className="study-kicker">RETRIEVE · CHECK · CORRECT</span>
      <h4>{exercise.title}</h4>
      <p>
        <MathText>{exercise.prompt}</MathText>
      </p>
      {exercise.visual && <ChemistryVisual kind={exercise.visual.kind.replace('chem-', '')} />}
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (save.isPending || save.data) return
          const body: Attempt = request ?? {
            requestId: crypto.randomUUID(),
            subjectId: subject.id,
            midtermId: '1',
            version: subject.version,
            mode: 'PRACTICE',
            submissions: [{ exerciseId: exercise.id, answers }],
          }
          setRequest(body)
          save.mutate(body)
        }}
      >
        {exercise.fields.map((f) => (
          <StudyField
            key={f.id}
            field={f}
            id={`${exercise.id}-${f.id}`}
            value={answers[f.id] ?? ''}
            disabled={!!request}
            onChange={(value) => setAnswers({ ...answers, [f.id]: value })}
          />
        ))}
        <label className="chem-confidence">
          Before checking, how confident are you?
          <select
            value={confidence}
            disabled={!!request}
            onChange={(e) => setConfidence(e.target.value)}
          >
            <option>Not sure yet</option>
            <option>Fairly confident</option>
            <option>Very confident</option>
          </select>
        </label>
        <ErrorBox error={save.error} />
        {!save.data && (
          <button className="button" disabled={save.isPending}>
            {save.isPending
              ? 'Saving and checking…'
              : save.isError
                ? 'Retry this checkpoint'
                : 'Check checkpoint'}
          </button>
        )}
        {save.isError && (
          <p>
            Answers are kept unchanged for a safe retry. A saved attempt will also appear in your
            history.
          </p>
        )}
      </form>
      {save.data && (
        <div aria-live="polite">
          <h4>
            Saved · {save.data.earned}/{save.data.possible} points
          </h4>
          <p>
            {save.data.earned === save.data.possible
              ? 'Now explain why the alternatives fail, then revisit this later without the notes.'
              : confidence === 'Very confident'
                ? 'High confidence met a gap. Revisit the explanation before trying a new example.'
                : 'Use the feedback to repair the reasoning, then try again from memory.'}
          </p>
          {save.data.exercises[0].fields.map((f) => (
            <div key={f.id} className={`study-feedback ${f.correct ? 'correct' : 'incorrect'}`}>
              <strong>
                {f.correct ? 'Correct' : 'Review'} ·{' '}
                {exercise.fields.find((d) => d.id === f.id)?.label}
              </strong>
              <p>
                Expected:{' '}
                {displayStudyAnswer(
                  exercise.fields.find((d) => d.id === f.id),
                  f.expected,
                )}
              </p>
              <p>
                <MathText>{f.explanation}</MathText>
              </p>
            </div>
          ))}
          <div className="study-worked">
            <h4>Worked solution</h4>
            <ol>
              {save.data.exercises[0].steps.map((step, i) => (
                <li key={i}>
                  <MathText>{step}</MathText>
                </li>
              ))}
            </ol>
          </div>
          <button
            className="button secondary"
            onClick={() => {
              save.reset()
              setRequest(null)
              setAnswers({})
            }}
          >
            Try from memory again
          </button>
        </div>
      )}
    </section>
  )
}

function ModuleReader({
  module,
  subject,
  progress,
}: {
  module: LearningModule
  subject: Subject
  progress?: Progress
}) {
  const ids = [
    ...module.sections.flatMap((s) => [
      ...(s.checkId ? [s.checkId] : []),
      ...(s.exerciseIds ?? []),
    ]),
    ...(module.practiceIds ?? []),
  ]
  const completed = ids.filter((id) => progress?.exercises.some((e) => e.exerciseId === id)).length
  function checkpoint(id: string) {
    const exercise = subject.exercises.find((e) => e.id === id)
    if (!exercise)
      return (
        <p role="status" key={id}>
          This exercise is unavailable. Refresh the lesson to load the latest content.
        </p>
      )
    const saved = progress?.exercises.find((e) => e.exerciseId === id)
    return (
      <div key={id}>
        {saved && (
          <p className="study-caption">
            Completed · Best score: {saved.bestEarned}/{saved.possible}
          </p>
        )}
        <Checkpoint subject={subject} exercise={exercise} />
      </div>
    )
  }
  return (
    <article className="chem-reader">
      <header>
        <span className="study-kicker">
          {module.id.replace('lecture-', 'LECTURE ')} · ABOUT {module.minutes} MINUTES
        </span>
        <h2>{module.title}</h2>
        <p>{module.overview}</p>
        <p className="study-caption">{module.source}</p>
        <p>
          {completed}/{ids.length} checkpoints submitted · About ten minutes for the core review;
          allow extra time for calculations and feedback.
        </p>
      </header>
      <nav className="chem-section-nav" aria-label="Lesson sections">
        {module.sections.map((s, i) => (
          <a href={`#${module.id}-section-${i}`} key={s.title}>
            {i + 1}. {s.title}
          </a>
        ))}
      </nav>
      {module.sections.map((section, i) => (
        <section
          key={section.title}
          id={`${module.id}-section-${i}`}
          className="chem-lesson-section"
        >
          <span className="study-number">
            0{i + 1} · {i < 2 ? 'Build the idea' : 'Apply & connect'}
          </span>
          <h3>{section.title}</h3>
          {section.paragraphs.map((p) => (
            <p key={p}>
              <MathText>{p}</MathText>
            </p>
          ))}
          {section.formula && (
            <div className="chem-formula">
              {section.formulaTex ? <Formula tex={section.formulaTex} display /> : section.formula}
            </div>
          )}
          {section.diagram && <ChemistryVisual kind={section.diagram} interactive />}
          <Recall prompt={section.recall} model={section.modelAnswer} />
          {section.checkId && checkpoint(section.checkId)}
          {(section.exerciseIds ?? []).map(checkpoint)}
        </section>
      ))}
      {!!module.practiceIds?.length && (
        <section className="chem-source-practice">
          <span className="study-kicker">LECTURE CALCULATIONS · SOLVE, THEN REVIEW</span>
          <h3>Put the lecture into practice</h3>
          <p>
            Open a task, work out your answer, then submit to unlock the worked solution. Each task
            states its source and assumptions. Where a lecture has no numerical example, the task is
            labelled as an original extension.
          </p>
          {module.practiceIds.map((id, i) => (
            <details key={id} className="chem-source-task">
              <summary>
                {i + 1}. {subject.exercises.find((e) => e.id === id)?.title ?? 'Lecture exercise'}
                {progress?.exercises.some((e) => e.exerciseId === id) ? ' · Completed' : ''}
              </summary>
              {checkpoint(id)}
            </details>
          ))}
        </section>
      )}
      <details className="chem-worked">
        <summary>Optional guided example</summary>
        <span className="study-kicker">WORKED EXAMPLE · THEN TRY A NEW ONE</span>
        <h3>Follow the reasoning</h3>
        <p>
          <MathText>{module.worked.prompt}</MathText>
        </p>
        <ol>
          {module.worked.walkthrough.map((s) => (
            <li key={s}>
              <MathText>{s}</MathText>
            </li>
          ))}
        </ol>
        <p className="study-caption">
          Use Practice for a new numerical problem. Foundation and extension examples are labelled;
          mock calculations follow the calculation families found in the supplied decks.
        </p>
      </details>
      <section className="chem-takeaways">
        <h3>Close the notes. Can you reconstruct these?</h3>
        <ul>
          {module.takeaways.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p>
          Return tomorrow, then a few days later. Explain the ideas before looking at the answers,
          and mix them with a different lecture.
        </p>
      </section>
    </article>
  )
}

export function ChemistryLearn({
  subject,
  topic,
  progress,
}: {
  subject: Subject
  topic: string
  progress?: Progress
}) {
  const modules = (subject.modules ?? []).filter((m) => topic === 'all' || m.title === topic)
  const [selected, setSelected] = useState(modules[0]?.id)
  const module = modules.find((m) => m.id === selected)
  return (
    <div className="chem-learning">
      <details className="chem-method">
        <summary>How to use these 10-minute lessons</summary>
        <p>
          Read a short section, cover it, retrieve the idea, then check the explanation. Solve the
          embedded checkpoints without copying. After a worked example, switch to Practice and solve
          a different set of numbers. Repeat later and mix topics.
        </p>
        <p>
          Practice testing and spacing have strong support in the{' '}
          <a
            href="https://www.psychologicalscience.org/publications/journals/pspi/learning-techniques.html"
            target="_blank"
            rel="noreferrer"
          >
            Dunlosky review
          </a>
          .{' '}
          <a
            href="https://learninglab.psych.purdue.edu/downloads/2011/2011_Karpicke_Blunt_Science.pdf"
            target="_blank"
            rel="noreferrer"
          >
            Karpicke & Blunt
          </a>{' '}
          studied retrieval of science concepts. The{' '}
          <a
            href="https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/20072004.pdf"
            target="_blank"
            rel="noreferrer"
          >
            IES practice guide
          </a>{' '}
          recommends combining worked examples, problems, graphics and explanatory questions.
        </p>
        <p>
          Ten minutes is an estimate, not a mastery guarantee. Confidence and written reflections
          stay in this page; checkpoint scores are saved privately. This is original, unofficial
          preparation based on the supplied lectures, not a predicted exam paper.
        </p>
      </details>
      {modules.length > 1 && (
        <nav className="chem-module-grid" aria-label="Chemistry lessons">
          {modules.map((m, i) => (
            <button key={m.id} onClick={() => setSelected(m.id)} aria-pressed={m.id === selected}>
              <span>{String(i + 1).padStart(2, '0')} / 10 MIN</span>
              <strong>{m.title}</strong>
            </button>
          ))}
        </nav>
      )}
      {module && (
        <ModuleReader key={module.id} module={module} subject={subject} progress={progress} />
      )}
    </div>
  )
}
