# Aviation textbook and original-source practice

Route: `/study?subject=basics-of-aviation-and-meteorology&midterm=1`.
The subject picker preserves existing Engineering/Chemistry navigation; this new
subject opens a textbook/exam preparation split. English is the default. Select Magyar inside the subject for Hungarian. The backend
owns the canonical 96-page/16-chapter textbook and 120 original questions. See sibling
`backend/docs/STUDY_AVIATION.md` for source inventory, caveats, grading and import steps.

## Components and extension points

- `AviationStudy.tsx`: mode switch, paginated reader, gated recall/checks, source
  task library, exact paper attempt navigation, saved result review.
- `AviationDiagram.tsx`:25 authored SVG kinds, four adjustable physical models,
  two given-only problem diagrams and the allowlisted original figure renderer.
- `aviation-review.ts`: deterministic self-rated1/3/7/14/30-day scheduling.
- `aviation.css`: scoped off-white textbook theme,74-character reading column,
  restrained typography and responsive layout. Override global label/button/input
  rules explicitly; keep checkboxes/radio controls at intrinsic width.
- `types.ts`: optional `LearningSection.check`, so old Chemistry modules remain valid.
- `StudyPage.tsx`: new subject branch before generic topic selection.

Use the existing safe `Formula`/`MathText` KaTeX components. Do not write unescaped
TeX into normal JSX strings, trust arbitrary HTML, or render learner prose as markup.
SVGs teach approximate relationships, not operational aircraft limits. Interactive
sliders expose a label and numeric result; static SVGs have descriptive accessible
titles. Figure enlargement is an inline horizontal scroll, not a modal.

## Reading state and interaction

One page is visible. Previous/next and Alt+Left/Right navigate; inputs do not hijack
these shortcuts. Page headings receive focus. Contents/search, glossary, bookmarks
and review are optional panels. Each page has a model-answer disclosure and an
ungraded explanation box; some add numeric/choice/match/sequence checks. These
formative answers are not server-scored attempts. Private notes can store a learner’s
reasoning if they want it retained; temporary recall responses reset on page change.

`GET/PUT /study/reading` stores user-owned location and page state. PUT sends the
current version. Save notes explicitly, or automatically as part of successful
navigation/bookmark/review actions. Failed writes keep the draft and stay on the
page. A409 requires loading the latest saved state before continuing; the button
explicitly says it replaces unsaved edits. A failed refresh never discards the draft.
Browser close/reload warns for an unsaved note. Textbook/exam mode switching keeps
both views mounted so notes and unfinished attempts survive that local switch.
Navigating away/reloading still discards an unfinished exam; the UI states this.

The review panel uses self-ratings, not hidden AI mastery inference. Understood
marks completion and advances the interval; Review tomorrow clears completion and
resets the interval. UTC date-only scheduling is distinct from Budapest-local attempt
timestamps. No localStorage credentials, notifications or external tracking are added.

## Practice and mock invariants

All original prompts/choice order come from the backend unchanged except whitespace.
Source references and added input labels are shown separately. Four exact papers
contain88/13/15/4 tasks; no official timing/pass score is invented. Answers stay in
the local attempt when navigating, and blank submissions are permitted. Submit
freezes the payload/request UUID so a retry cannot create a duplicate score.
Source task keys/explanations are only returned after submission. Textbook model
answers are intentionally readable learning content and are only UI-gated.

The source orbital explanation is self-checked and contributes zero automatic
points. Numeric alternatives display explicitly on review. Result steps use typed
math. Completed/best-score badges come from persistent progress; recent dates use
`attemptDate`, including safe legacy fallback. Next Task is offered after practice.

Figures are **not public static assets**. Authenticated same-origin images use
`/api/v1/study/figures/...`, preserve original credits, and are served no-store.
The AFM figure has an original red worked projection; its caption discloses that
hint in practice/mock rather than pretending it is an unseen-answer exercise.

## Verification and deployment

API contract **13** is paired with backend1–13 and FlywayV14 reading state.
Full frontend suite:110 passing; six focused tests cover page isolation, math/check
feedback, notes/navigation/failure retention, bookmarks/review, complete ordered
mock submission with blanks, completion/date/Next Task and interactive bank/load.
Lint and build passed. Standalone SVG previews were inspected and125 authored TeX
expressions rendered under strict KaTeX. No browser-driven QA was performed.
Released and verified on 2026-12-12 at 13:43:33 Europe/Budapest. See the Aviation release entry in [STATUS.md](STATUS.md) for CI, running revisions, backup and public bundle verification.

## Hungarian edition · 2026-12-19

- English is the initial selection. The English and Magyar buttons set the language for the reader, authored SVG figures, controls, glossary, checks, exam library, papers and result review. The portal shell stays English. Original source images, filenames and user notes stay unchanged. Hungarian explanations sometimes condense the original.
- The preference is stored in this browser under `aviation.language` (en or hu). If storage is unavailable, the in-memory selection still works. This scoped setting does not affect the Chemistry retake.
- Read module titleHu and sectionsHu by the original module ID and section index. Use original IDs for note, bookmark, recall and scheduling state. Check options match by position. StudyField accepts translated optionLabels and uses the original option values in application state. Language changes must never reset input or substitute translated strings into graded requests.
- Match exercise fields by ID, then match options by index. Both the translated and English prompts are searchable. Reviews use stepsHu after submission, with English fallback for unmatched historical results. Papers retain source IDs, ordering and exercise membership. New translations belong in the backend scripts/aviation_hu directory. Add authored diagram labels and glossary entries in the paired frontend components.
- Run the AviationStudy tests for language switching, input retention, paper submission and graded review. Verify both languages with the API 15 catalogue. Inspect label lengths, math, unit rendering and the difference between study checks and gated exam explanations.
