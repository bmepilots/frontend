# Chemistry learning UI

## Navigation and content

Open **Exam prep → Chemistry → Chemistry midterm → topic**, or choose **Full midterm review**. Chemistry defaults to Learn. All twelve lecture topics have a ten-minute module, Practice tasks and access to the full mixed mock. The subject, midterm and topic remain in URL query parameters; the StudySubject key resets transient state on a scope change. Both existing Engineering midterms remain intact.

The backend supplies 12 original modules and 124 tasks: 72 theory, 24 varied checkpoints and 28 numerical problems. Twenty calculations follow end-of-deck exercise families and are mock-eligible; eight labelled original extensions stay in Practice. The authoritative source inventory, factual corrections, mathematical conventions and generation workflow live in [the backend Chemistry guide](../../backend/docs/STUDY_CHEMISTRY.md).

## Component ownership

| File                  | Responsibility                                                                                                                                                                                |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `StudyPage.tsx`       | Subject/midterm/topic routing; Learn/Practice/Mock tabs; current scope, submission/retry, history, Completed/best points and Next Task. Chemistry uses explicit subject-scoped progress URLs. |
| `ChemistryLearn.tsx`  | Module picker/reader, four sections, written retrieval prompts, confidence, two embedded saved checkpoints, worked example and reconstruction checklist.                                      |
| `ChemistryVisual.tsx` | Code-native accessible SVG diagrams; interactive activation pathway, half-life and bypass-ratio controls. No externally loaded images or executable catalog HTML.                             |
| `StudyField.tsx`      | Shared numeric/equation/short inputs, single-choice radios, matching selects, multi-select checkboxes and undoable sequence buttons.                                                          |
| `answer-format.ts`    | Expected-answer display and field completion counting; partial sequences are not shown as completed answer fields.                                                                            |
| `chemistry.ts`        | Shuffle and mock assembly with all twelve topics, 15/20 theory questions and one eligible final calculation. Backend revalidates the blueprint.                                               |
| `types.ts`            | Typed public modules and optional `lastAttemptAt`; existing Engineering data remains compatible.                                                                                              |
| `chemistry.css`       | Reader, checkpoint, diagram and review styling; mobile module grid and scrollable diagrams.                                                                                                   |
| `Chemistry.test.tsx`  | Mock composition, scoped loading, reflection gating, checkpoint replay, complete mock submission, varied controls and diagram exploration.                                                    |

## Learning interaction

Each lesson alternates short explanations with recall before revealing a model answer. A worked example ends with a prompt to solve different data in Practice. Graded checkpoints offer per-field expected answers and explanations; a successful request invalidates scoped progress caches, so the same task also receives its Completed/best-score badge in Practice. A zero score still means the checkpoint was submitted, not mastered.

Confidence and free-written reflections are local component state, explicitly **not automatically graded or saved**. Short-answer tasks only grade a named factual term. There is no LLM grader, chat service, external analytics or new credential. Leaving/reloading the page discards unfinished responses. Saved scores and full result snapshots are private to the account.

The visible How to use these lessons panel links primary learning evidence: [Dunlosky review](https://www.psychologicalscience.org/publications/journals/pspi/learning-techniques.html), [Karpicke and Blunt](https://learninglab.psych.purdue.edu/downloads/2011/2011_Karpicke_Blunt_Science.pdf), and [IES practice guide](https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/20072004.pdf). These motivate retrieval, spacing, self-explanation and worked-example/problem alternation. Ten minutes is an estimate. Practice flags tasks below their best full score or last attempted at least three days ago. The latter is a simple date heuristic, not a personalised forgetting curve, scheduled notification or proof of mastery.

## Mock format and scoring

Choose **15 theory + 1 calculation** or **20 theory + 1 calculation**. Each generated mock includes every lecture at least once, no more than two theory questions from a lecture, no duplicate task and one eligible numerical problem last. The calculation requires typed results, often multiple intermediate/final values. These are finite authored variants, not arbitrarily generated numbers. All mocks are untimed, original and unofficial; there is no known official grading scheme.

Navigate freely using the question navigator and Previous/Next question. Answers remain in memory. Hints and evaluation are hidden until Finish and evaluate submits the whole paper. Each field is worth one practice point, so the calculation has multiple points and total possible points depend on its field count. Blank fields earn zero. After evaluation, inspect explanations, diagrams, expected values and collected best scores. Next Task is for single-task practice, follows the current filtered catalog and stops at the last task.

## API and retry rules

Requires backend API contract 9. `GET /study/subjects` supplies public metadata and questions; keys are excluded, while lesson model explanations and worked-example walkthroughs are intentionally instructional. Chemistry progress uses `/study/progress?subjectId=chemistry&midtermId=1`; never fall back to the legacy Engineering default merely because both midterms use id1.

Checkpoint and practice submissions use mode PRACTICE; mock uses MOCK, no paperId. They include the current catalog version and a new request UUID. At the first submission, freeze the exact request and input state. A network-error Retry must reuse it to avoid duplicate points when the first response was lost. Do not silently regenerate requestId. Successful results can also be reopened through saved history. Existing cookie sessions and CSRF API client are reused.

Sequence values join option labels with `>`; multiple selections join with `|`. Matching uses exact option strings. Numeric tolerance is 0.5% or 0.000001 displayed units; compound units must match. The server owns grading, format validation and authorization. All visible copy and accessibility labels are English.

## Diagrams and accessibility

Diagrams are schematic teaching aids, not a chemistry simulator or measured apparatus. Standard SVG text/tspan labels keep them rasterisable and accessible. Category cards do not use arrows that would imply transformation. Ion-count schematic explicitly states its electron dots are illustrative. The catalyst control changes the route while retaining endpoint energies; half-life bars preserve fractional scale; bypass ratio uses bypass/core. Flow width is schematic, not a quantitative encoding.

Controls use native buttons, radios, checkboxes, selects and text inputs, with labels and disabled states. Question headings receive focus on navigation. SVGs have role/title labels. Module grids collapse on small screens; figures preserve legible minimum width with local horizontal scrolling. Automated jsdom tests and standalone React-SVG inspection do not replace a full authenticated browser, responsive layout and keyboard walkthrough. Current evidence/limitations are in STATUS.

## Extending safely

Edit lessons/questions/calculations in backend Python sources and regenerate the runtime JSON. Add visual kinds in ChemistryVisual only when they teach a specific relationship. Update the shared grader and StudyField together for new answer kinds. Never ship an answer key as a frontend bundle or infer grades from browser code. Preserve subject/midterm/current-version scoping and immutable historical snapshots. A changed module count requires coordinated client/server mock rules. Update README, ARCHITECTURE, this guide and STATUS with actual verification results.

## Dedicated Chemistry ABCD practice — 2026-11-27

Added 60 new intermediate single-best-answer questions, five per lecture, under stable `chem-abcd-{lecture}-{number}` IDs. Each has four distinct options, one correct key and a reasoning explanation. Situational interpretation, misconceptions and short quantitative reasoning replace implausible distractors. The Chemistry catalog now contains 184 tasks; all previous 124 tasks and saved results remain unchanged.

Chemistry's separate **ABCD practice** tab filters these questions by the selected topic; **Full midterm review** exposes all 60. Start the set or choose a question, evaluate each answer, then use Next Task. Native radio options display A/B/C/D; wire values remain the exact option strings. Each evaluated answer is a standard one-task PRACTICE attempt, with existing private history, Completed and collected best points. This is a sequential practice set, not a new 60-answer mock submission. Existing mixed mocks keep their original theory pool and format.

Contract10 coordinates availability of the new content and frontend tab; no API payload or schema change. Catalog version stays chemistry-2026-v1 because this is an additive bank extension with unchanged old grading. `scripts/chemistry_abcd.py` owns the authored questions; the existing generator appends them using a separate RNG so earlier option orders do not change. Regenerate JSON with Python and maintain this source alongside it. SQL backups already cover saved answers; no new infrastructure is needed. Verification and rollout evidence follows below.

## Chemistry slide refresh — 2026-11-28

November refresh: typeset lesson formulas, embedded numeric/ABCD practice, end examples and source changes are documented in [STUDY_CHEMISTRY_REFRESH](STUDY_CHEMISTRY_REFRESH.md). Catalog content now totals 216 tasks; original 184 tasks and saved results remain unchanged. Contract 11 coordinates the new metadata/content.
