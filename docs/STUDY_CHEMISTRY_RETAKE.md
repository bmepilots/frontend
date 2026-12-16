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

## Calculation expansion on 2026-12-16

The original 75 tasks and A–E papers above remain unchanged. The additive catalog contains 65 theory questions and 38 numerical exercises. The existing version stays in place because previous grading is identical and the progress query scopes best scores to that version. A separate retake ID per lesson exercise keeps attempts independent of midterm 1.

- The new photo supports an 8-point lime-softening calculation with three stages and a 6-point standard Gibbs reaction calculation. Some digits and the formation table are obscured. Both are reconstructed exercises. F combines these with 13 selected A–E questions and retains the original scoring rules. The separate methanol enthalpy exercise is additional practice.
- For lime, use 3.5 mmol/L carbonate hardness and 0.5 mmol/L free carbon dioxide, 2000 m³/day, 80% active CaO. The checks are 224 g/m³, 448 kg/day pure and 560 kg/day commercial. L7 p28 gives the two-term model. Earlier L7 p23 explicitly adds a magnesium term. L7 p27 uses calcium and magnesium salts to calculate hardness in CaO equivalents.
- For CO + 2H₂ → CH₃OH(g), use [NETL table 3](https://netl.doe.gov/projects/files/ThermalandElectrochemicalPowerPlantDesignandCostEstimation_112923.pdf#page=17) at 298 K. The supplied gas-phase formation data give −25.1 kJ/mol for ΔrG° and −91.0 kJ/mol for ΔrH°. L3 pp20–25 supports the weighted formation-sum method. The signs, phases and chosen quantity matter.
- In prior exam evidence, the fixed-volume law has different pressures and temperatures from L4 p8. The corrosion question changes L9 p30 from aluminium to iron and changes current density and valence. Recalled decay and flue-gas questions lack confirmed original values. No evidence that every exam copied a slide verbatim.

The 24 previous lesson-end examples are available in EN/HU, with the older magnesium calculation added separately. The 21 source-based cards cover L3 pp24–25 and earlier p36, L4 pp8,21–22, L5 pp28,35–37, L6 p32, L7 pp27–28 and earlier p23, L8 p12, L9 pp30–31 and L10 pp23–26. Four supplementary examples cover L1, L2, L11 and the retained L12. The two archives and source corrections are documented in [the slide review](STUDY_CHEMISTRY_REFRESH.md).

The new section links use section=calculations and section=formulas. The searchable formula sheet has 26 bilingual entries for the 38 calculations. Each entry gives final formulas and unit conventions with links back to corresponding practice. During practice, the relevant card starts collapsed. Mock sessions show neither the reference nor reasoning maps before grading. Results expose the card and worked steps. The flue-gas shortcut is explicitly limited to a dry-gas approximation. Wet-gas grading uses the O₂/N₂ balance.

Backend generation uses scripts/generate_chemistry_retake.py and scripts/chemistry_retake_calculations.py after chemistry-v1.json exists. The script checks coverage and matches field labels, explanations and points by order with strict zip lengths. StudyRetakeTest checks cross-bank prompts, field IDs, units, numerical keys, F placement and sign errors. Frontend retake-formula-data.ts owns the reference equations and localized units. RetakeFormulas.tsx renders them. Keep formulaKey aligned with visual kinds, including separate formation H/G and magnesium routes. Add a corresponding reference for any new numeric family. There are no new database objects, endpoints or request fields. Backend contract 14 adds lecture and extension origin strings alongside the established values.

## Guided calculation review

The compact formula sheet retains the original summaries. Practice exposes the method and symbol table inside a closed disclosure. Review displays the method, marked-up equations, a symbol table with column and row headers, then the numbered worked solution. Mock questions have no method disclosure. Older results use the stored steps available in the response.

Each family in retake-formula-data.ts needs a matching entry in retake-guides.ts. Use an English and Hungarian rationale, then rows of safe TeX symbol, unit, English description and Hungarian description. Use 1 for dimensionless quantities and a dash for operators. Numerical substitutions belong in the backend generator scripts/chemistry_retake_solutions.py. The release includes 26 guides, 185 symbol rows and 38 numerical exercises. Verify both render modes, restricted KaTeX, bilingual coverage and mock visibility with ChemistryRetake.test.tsx. Recheck all real task keys when a new backend visual kind appears.
