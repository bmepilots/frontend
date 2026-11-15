# Second engineering midterm

## Member flow

Open Exam prep → Basics of (Mechanical) Engineering → Second midterm → a topic or Full midterm review. First midterm still contains the original 38 electrical exercises and their progress. The second bank adds 36 original tasks: 24 short drills and 12 composite tasks shared with three complete mock papers. Topics are Measurements, Statics and beams, Motion and dynamics, and Springs and energy. Ten Learn cards explain the relevant methods and common mistakes.

Practice can be filtered by Foundation, Developing or Challenge. Completed means a submitted/evaluated task, including a partial score. Collected points sum each task's best result once, using its actual field weights. Counts follow the topic and difficulty selection. After evaluation, Next Task follows that filtered catalog order, resets answers, focuses the heading and stops at the final task. Changing midterm/topic discards unsaved drafts, as before; evaluated attempts stay on the server.

Mock exam offers Paper A, Paper B and Challenge Paper C. Each has four 25-point tasks in the supplied sample's sequence: measurements/histogram, beam statics, vehicle motion, springs/work. Paper C adds two beam loads and a mixed spring network. A full paper must be submitted before feedback appears. Question navigation keeps entered values. Blank fields receive zero; retries reuse the request UUID/payload. Try again starts a new request with blank answers and the same paper selection.

These are untimed study scores. Theory is adapted to choices and diagrams to numeric control values; the app does not grade handwritten derivations or freehand sketches. No official pass threshold is asserted. The backend's [source analysis](../../backend/docs/STUDY_MIDTERM_2.md) maps all nine supplied PDFs, identifies source discrepancies and records numerical conventions. Original documents and extracted images are not copied into the web bundle.

## Rendering and accessibility

`MechanicsVisual.tsx` renders code-native SVG, with no diagram library or remote image requests:

- Measurement samples are displayed as a readable grid. Histogram bars use the learner's count/density inputs and actual bin widths. Density probability is area, not the sum of heights.
- Beam schematics identify the pin/roller, span and applied forces. N/V diagrams use constant segments and jumps; M is piecewise linear. Right/up, tension and sagging conventions are stated in the question. Charts plot positive values upward.
- Motion graphs share the learner's phase times. Velocity is linear between phase boundaries; acceleration is piecewise constant. Position uses cubic Hermite curves from entered endpoints and the supplied boundary velocities; the correct entries reproduce the constant-acceleration quadratics and cruise line.
- Spring schematics show single, series, parallel or mixed assemblies. Unknown stiffnesses are labelled `?`; supplied stiffnesses and total force/extension are displayed. Force–extension charts distinguish supplied data from learner-driven curves.

Chart metadata contains givens or field references, never unknown expected answers. During an attempt, only current answers resolve references. After evaluation, diagrams use the returned saved solution fields. Missing/invalid values leave gaps; decreasing phase times do not generate reversed segments. Number parsing is bounded and does not execute input. Preview accepts the displayed compound unit, normalized powers/separators, simple-unit SI prefixes and explicit km/h→m/s conversion. Other compound conversions are not guessed. Server grading is authoritative and uses a 0.5% or 1e-6 displayed-unit tolerance.

SVGs have accessible names, visible axes/units and expandable numerical tables. The chart column moves above the form at narrower widths, paper cards stack, and diagrams scale within their containers. Standalone SVG inspection, jsdom component tests and a production build are distinct from full desktop/mobile browser and keyboard verification; record what was actually checked in STATUS.

## API and state ownership

This frontend requires API contract **8**. Backend still supports 1–8. `midtermsFor` consumes server metadata and retains the first-bank fallback for older fixtures. Each nested bank has its own version, lessons, exercises and named `papers`. The logical subject ID stays the same. The workspace key includes selected bank version and midterm, and the progress query key includes subject/midterm.

Second-midterm progress requests send `/study/progress?subjectId=basics-of-engineering&midtermId=2`. First-midterm requests retain the legacy default route. Attempts send `midtermId` and, for mechanics mocks, `paperId`; the server validates ordered paper membership and computes weighted scores. The client never calculates correctness or persists credentials/drafts in local storage. Per-field points are shown in labels; best-score denominators sum weights rather than field counts.

Backend Flyway V13 defaults earlier attempts to midterm 1. It does not rewrite old results. History/results stay private to the current account, with date formatting and error/retry behavior preserved. The existing Docker MariaDB, backups and guarded image updater are reused. Publication is not proof of deployment; STATUS records the exact outcome.

## Maintenance map

| File                                                  | Responsibility                                                                                      |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `types.ts`                                            | Bank/midterm/paper, weighted field and typed visual DTOs; original six-question mock selection      |
| `curriculum.ts`                                       | Metadata-driven hierarchy, topic descriptions and relevant lessons                                  |
| `StudyPage.tsx`                                       | Topic/difficulty selection, weighted progress, named papers, request lifecycle and evaluated review |
| `MechanicsVisual.tsx`                                 | SVG schematics/charts and numeric alternatives                                                      |
| `study.css`                                           | Scoped study layout, paper cards and responsive visuals                                             |
| `plot-number.ts`                                      | Bounded unit-aware preview parsing, independent of React                                            |
| `Mechanics.test.tsx`                                  | Separate midterm flows, paper submission, weights, Next Task and visualization/units                |
| `../../backend/scripts/generate_mechanics_catalog.py` | Deterministic original content, calculated keys and metadata                                        |

When adding a bank, extend backend ownership/validation before exposing its card. When adding a chart kind, update both DTOs, rendering and tests. Never embed the backend resource (with keys) in the frontend. Version changed answer meanings/weights server-side so old best scores do not contaminate a new bank. Keep source analysis, README, ARCHITECTURE and STATUS current in each affected repository.
