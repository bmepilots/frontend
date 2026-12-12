# Bilingual Chemistry retake preparation

Route: `/study?subject=chemistry&midterm=2`, selected through Exam prep →
Chemistry → Retake preparation / PótZH. Existing midterm 1 and Engineering
routes are preserved. The user explicitly requested Hungarian for this new
preparation; English remains the default. The outer application shell remains
English. No global translation framework or automatic machine translation is
introduced.

`ChemistryRetake.tsx` provides Patterns & revision, Practice, Mock exams and My
results. It consumes the backend catalog and private result snapshots; no keys
are bundled in frontend code. The backend's
`docs/STUDY_CHEMISTRY_RETAKE.md` is the canonical evidence and authoring guide.

## Learning behavior

- 39 normalized observed MCQs, 26 new MCQs and 10 calculation tasks, organized
  into five 13+2 papers. Every paper has 40 possible points, with an 8-point and
  a 6-point calculation. A/B/C are explicitly assembled study papers; missing
  original calculation pairings are not invented as historical facts.
- Bilingual guide explains the observed wording patterns, lecture matches,
  source limitations, half-life and wet-flue-gas oxygen balance. Formulas use
  the existing bounded, trusted-off KaTeX renderer and local fonts.
- Practice filters by topic and source origin. Completion and best signed
  score come from persisted per-user progress. After grading, Next task follows
  the current filtered list and wraps to the first task.
- A 45-minute paper is advisory/self-timed, not automatically terminated.
  During a mock, source references, hints, worked diagrams and solutions are
  hidden. Users can move backward and forward and clear a choice to leave it
  blank. Only the complete paper is submitted.
- Theory scoring: +2 correct, −1 wrong, 0 blank. Calculation partial credit is
  for explicit intermediate numeric fields; written derivations are not graded.
  Wrong numerical fields do not incur a penalty. A negative score is valid and
  must not be clamped to zero.
- Feedback explains answers in the selected language. Numerical work includes
  rendered formulas and localized HTML reasoning diagrams/decay bars. History
  uses stored questions, not current live catalog keys. Dates are formatted in
  Europe/Budapest with guarded invalid/missing values.

## Locale and request invariants

`Exercise.hu` aligns fields by ID and choice options by index. The displayed HU
option is never submitted: the underlying radio value is the English canonical
option. `retakeAnswer` localizes stored English choice answers and formats
numeric results without long floating-point tails. Language changes are local
presentation state; they neither restart attempts nor fork saved progress.

All requests use `subjectId=chemistry`, `midtermId=2`; mocks add `paperId`.
The first submission captures an immutable `Attempt` and UUID. Failed saves
lock editing and retry the same body, preventing duplicate attempts after an
ambiguous network response. Existing API client handles sessions and CSRF.
No credentials or answers are persisted to localStorage. An unsaved attempt
does not survive page reload/navigation; explicitly exiting it asks to discard.

New optional response data: paper `titleHu`/`descriptionHu`, subject
`retakeGuide`, exercise public `hu` and `source`, result field
`explanationHu`/`awarded`, result exercise `stepsHu`. API contract 12 is required.
Old banks and old stored result JSON may lack these fields and remain valid.

## Files and validation

- `ChemistryRetake.tsx`: dedicated view and submission state machine.
- `retake.ts`: answer localization and robust local date display.
- `retake.css`: responsive cards, choice states, feedback and visual maps.
- `types.ts`: additive optional contract types.
- `StudyPage.tsx`: routes only Chemistry midterm 2 into this view.
- `ChemistryRetake.test.tsx`: canonical translation submission, result/Next
  task, whole mocks with hidden hints, negative scores, retry UUID and dates.

Run lint, tests, production build and Prettier; validate all authored TeX from
the backend bank with production KaTeX options. Browser verification is separate
and must not be claimed from jsdom/build tests. STATUS records actual evidence.
