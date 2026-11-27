# Chemistry lesson refresh

## What changed

The November slide archive updates lectures 1–11. Lecture 12 remains from the earlier archive. The backend catalog now has 216 tasks; all 184 previously released tasks are preserved, including the separate 60-question ABCD set. Mock exams still ask 15 or 20 theory questions plus one calculation; the calculation pool now includes gas pressure, a boiler heat balance, flue-gas excess air and a numerical Bernoulli diagram (24 eligible calculations total).

Each four-section lesson includes its existing two varied checkpoints, one relevant ABCD question and one new short numerical problem. The end contains expandable source calculation cards. Core reading is approximately ten minutes; full problem solving takes longer. Source anomalies are explicitly explained in the content, and four decks without numerical end examples use labelled original extensions. The backend's `docs/STUDY_CHEMISTRY_REFRESH.md` contains the authoritative page-by-page source mapping and numeric references.

## Components and contracts

- `ChemistryLearn.tsx`: module navigation, core sections, linked checkpoints, source task cards, optional guided examples and saved best-score badges. Both source and quick calculations reuse the existing one-exercise PRACTICE mutation. Each pending/retry request freezes its UUID and answers; no automatic mutation retry. Returned field feedback and worked solution steps appear after successful evaluation. Revisit/reset permits retrieval from memory. Submitted tasks use the same private scores as the Practice tab.
- `types.ts`: section `formulaTex?: string`, `exerciseIds?: string[]`, module `practiceIds?: string[]`. Optional/null-safe reads allow the earlier shape to render; missing linked exercises show a refresh message instead of a non-null crash. The release nevertheless requires backend contract 11 so rollout cannot omit the new content.
- `MathText.tsx`: explicit inline `\(...\)` parsing; `Formula` uses KaTeX 0.19.1, locally bundled CSS/fonts, HTML+MathML output, `trust:false`, strict parsing, bounded expansion and dimensions. Ordinary prose stays escaped React text. No author-supplied HTML is directly rendered. Invalid formulas fall back to escaped notation without breaking the lesson. Do not enable trust or add user-controlled macros/HTML commands.
- `StudyPage.tsx`: uses the same math renderer for exercise prompts, returned field explanations and worked steps, including mock review. Older plain strings still render as text.
- `ChemistryCalculationVisual.tsx`: six original SVG diagrams for rigid vessels, boiler energy, oxygen/nitrogen tracing, ICE tables, rising pipes and coal washing. `ChemistryVisual` dispatches to these. The diagrams expose accessible titles and show concepts/givens rather than calculated solutions.
- `chemistry.css`: source-card spacing, native details/summary controls and horizontal overflow within wide formulas. Keep display math inside bounded containers on narrow screens.

Existing textual recall and confidence remain transient UI state; no claim of automatic grading for free explanation is introduced. Source cards keep long calculation sets out of the initial reading path. Optional guided examples are instructional and intentionally available without submission; the source exercise keys/steps are not in the public exercise payload.

## Extending content

The backend owns all lesson copy, explicit TeX and exercise IDs in `scripts/chemistry_refresh.py`; regenerate its JSON with the catalog script. Use a fresh exercise ID when changing a released answer key or givens. Match every linked ID to its topic, maintain source page/provenance and explicitly label original extensions. Add Java/TypeScript metadata together and update Docker contract labels when required. No SQL migration or local-storage format is involved.

Formula authoring examples: `\\frac{m}{M}` in a JSON string for display TeX; prose uses `\\(n=m/M\\)` with properly escaped JSON backslashes. Do not use raw TeX in an ordinary field unless its renderer supports it. Units remain ordinary strings on input fields so the backend's numeric parser is unchanged. Avoid loading a remote math CDN or copying lecture PDFs into frontend assets.

## Verification

`MathText.test.tsx` verifies fractions/powers/MathML, escaped HTML, unsafe TeX rejection, readable errors and accessible diagram labels. `Chemistry.test.tsx` verifies numeric inputs in lessons, collapsed source cards and worked solutions gated by submission, alongside prior idempotent retry/mocks/ABCD navigation tests. Run lint, test, build and format checks before release.

A local cross-repository audit parses every authored `formulaTex` and inline math segment using production KaTeX options. Source exercise arithmetic is verified by backend tests and conservation residuals. Standalone React SVG rendering is useful for diagram inspection but is **not** a browser layout walkthrough. Actual verification, including any browser-access limitation and deployed revision, belongs in STATUS.

No external math service, secrets, new storage or database service is needed. The study route owns the KaTeX bundle; existing images/backups remain sufficient for recovery.
