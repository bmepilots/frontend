# Frontend architecture

Updated: 2026-10-10.

## Stack and composition

React 19, TypeScript strict mode, Vite, React Router, TanStack Query, Lucide icons, react-markdown + remark-gfm. Lockfile pins the dependency graph. No global Redux-style state is needed. `src/main.tsx` composes QueryClient, BrowserRouter and AuthProvider. `src/app` owns routes/layout/styles; `src/features` owns screens and domain behavior; `src/shared` owns transport, DTO types, formatting and small UI primitives. Feature routes are lazy-loaded with Suspense; the public login stays eager. Prettier and ESLint define a repeatable source style.

## Container and gateway boundary

The image builds with Node 24.15.0 and runs Caddy 2.10.2 serving only the compiled bundle. Caddy proxies `/api/*` to the internal backend without changing the URI; no API hostname or credential is embedded in browser assets. This keeps cookie sessions, CSRF and downloads on the same origin. Non-API routes use the SPA fallback; static responses request revalidation with `Cache-Control: no-cache` to avoid retaining an old entry document after deployment. Backend API cache/security headers continue to apply, with gateway-wide baseline headers for content sniffing, referrers and browser capabilities.

The runtime image requires API contract `8` through `io.bmepilots.api.requires`; the backend advertises that contract through `io.bmepilots.api.contracts`. Contract 5 adds authenticated exam preparation and retains contract 4, which adds administrator mail-forwarding settings/status to staged uploads, administrator password resets and last-successful-sign-in metadata. The updater must match these labels before replacing either image, because independent successful CI runs do not guarantee the same API contract. See `docs/CI.md` for maintenance rules.

The request-body ceiling is `263192576` bytes, exactly 251 MiB, retained for older direct clients. Current document creation uses up to five separate multipart requests, each carrying one file of at most 50 MiB, followed by JSON publication. Thus each upload stays below Cloudflare's 100 MB request limit without reducing the total size of a post. The backend independently enforces count, size, ownership and expiry.

The Caddy global `trusted_proxies` setting accepts only `CADDY_TRUSTED_PROXY` (loopback by default; the public override selects the fixed cloudflared address). `client_ip_headers CF-Connecting-IP` resolves a visitor address only from that peer. The API proxy replaces `X-Forwarded-For` with `{client_ip}` and removes `Forwarded`, `X-Real-IP` and `CF-Connecting-IP` before forwarding. Untrusted callers therefore cannot forge a visitor address using these headers. The backend must independently restrict its proxy trust to Caddy's fixed internal address. Cloudflared and Caddy addressing is owned by the db deployment, and the gateway has no public port. Preserve both boundaries together when changing networks.

Canonical deployment is in `../db/deploy`, replacing the unversioned deployment draft. The base publishes no ports, and MariaDB/backend remain private to Docker networks. `compose.loopback.yml` publishes only the gateway at VM `127.0.0.1:8088` for SSH-forwarded HTTP verification and temporarily disables Secure cookies. Public HTTPS must restore Secure cookies and omit that preview override. The db preparation/start scripts own the `/srv/bmepilots` mount check, persistent storage permissions and service health ordering. See STATUS for actual run evidence; container or workflow files alone do not prove deployment or image publication.

## Feature map

- auth: session provider, public login/registration, password change.
- dashboard: aggregate API and overview cards for announcements, documents, upcoming events, links and personal unread count.
- announcements: list and admin Markdown editor.
- documents: shared post list/detail, per-file staged uploads with retry and cleanup, JSON publication, file download, comments and author/admin actions. `PostEditor.tsx` owns the temporary upload lifecycle.
- calendar: month/agenda views, date/type filtering and event editor; `calendar-dates.ts` owns civil-date calculations.
- links: categorized external links, member contribution and owner/admin editor.
- mail: local inbox, filtering, sandboxed message view, downloads and personal flags; successful opening marks read once per opening.
- admin: shared admin navigation, user/approval/settings/audit/mail operations, reusable category manager, member sign-in timestamps, `PasswordResetDialog.tsx` and `MailForwardingPanel.tsx`.

Admin content routes reuse feature pages. Documents/calendar are community screens with author/admin actions; links additionally exposes admin category management. Backend authorization is authoritative. The route guard hides private views for anonymous/pending users and admin views for ordinary members; it is not the security boundary. Legacy `/knowledge/*` and `/admin/knowledge/*` routes redirect to documents; the old knowledge component is no longer routed. The backend preserves the archive and rejects legacy writes with 410.

## API/session contract

All requests go to /api/v1 via shared/api/client.ts. Fetch uses same-origin cookies, no-store caching, structured errors and a lazily initialized CSRF token. Mutation headers use the backend's reported headerName. Login/logout and 401/403 responses reset the cached token; the next mutation obtains a fresh one. CSRF refresh is not a prerequisite for publishing a successful login to the route guard. A generation marker prevents an earlier in-flight token response from restoring a previous session's token. On an expired private API session, an event removes private page queries and sets the observed session query to null. Credentials and mail bodies are never persisted to localStorage.

Preserve the observed `['session']` query when clearing private cached data. Removing that query disconnects the provider from subsequent login updates and can leave the login screen visible after the server accepts the credentials. Session lookup receives an AbortSignal, and login/logout cancels an older lookup before publishing the new user/null value so a stale response cannot undo that transition. Successful login puts the returned user into the session query and the login route redirects to the dashboard. Six rendered tests use the real App/route guards under React StrictMode to cover that transition, delayed stale lookup, an existing session, failed credentials, expiry/repeat sign-in/logout, and an unavailable secondary CSRF refresh. Check STATUS for actual results.

The backend clears a revoked session cookie while still allowing public authentication/configuration routes; protected routes remain 401. This lets a member sign in again directly after expiration or password/session revocation without a failed first attempt caused by the obsolete session. A 401 from a private request clears frontend session state and private query data.

### Administrator password reset

`PUT /admin/users/{id}/password` accepts `{newPassword, version}` and returns the updated `User`. The ordinary API client supplies same-origin cookies and CSRF; the backend enforces admin authorization, nonblank 12–128-character passwords and optimistic concurrency. The Members screen captures the target object when the dialog opens. It does not silently substitute a refreshed version into a submitted reset. A 409 refreshes the member list, disables resubmission and requires reopening to review current details. Resetting does not change account status, role or lastLoginAt.

The dialog uses uncontrolled password inputs with `autocomplete="new-password"` and a transient async submit handler, deliberately avoiding a TanStack Query mutation whose variables could retain a plaintext password. Client validation preserves exact password characters and checks confirmation; whitespace-only input is rejected. Inputs are cleared immediately before the request, on cancellation through unmount, and after a successful dialog close. React state contains only pending/error/conflict flags, not the password. The UI locks duplicate submissions and native-dialog Close/Escape while pending. A failed request requires password re-entry. No password appears in a notification or gets sent by email.

Successful resets for another member invalidate admin queries and display a name/email-only status notice. Self-reset dispatches the existing `session-expired` event as a CustomEvent with the non-secret reason `password-reset`. The provider cancels an obsolete session lookup, clears CSRF and private cached data and publishes a null session without deleting its observed query. It also holds a boolean `passwordReset` notice flag in memory; `AuthPage` reads that flag for the fixed English sign-in-again notice. The explicit navigation and Protected route guard both lead to `/login`, so the notice must not rely on navigation state, which competing redirects can replace. A late ordinary session-expired event retains the notice; successful sign-in or explicit logout clears it. A full page reload also discards this memory-only notice. No logout request is required after the backend has revoked the session. Backend tests remain authoritative for revocation, permissions and audit redaction.

The transport accepts FormData for uploads and leaves Content-Type unset so the browser generates a matching multipart boundary. It still attaches CSRF. `POST /documents/uploads` receives a single `file`; `POST /documents` then receives `{title, description, uploadIds}`. Successful stages are reused after a failed transfer. A publication attempt freezes the file selection and reuses the same IDs on retry, because a lost response may mean the post already exists. A 404 on publication disables retry and asks the member to check the list; it never automatically reuploads consumed IDs. Removal, cancel and editor unmount request best-effort deletion of unconsumed stages, while backend expiry handles unreachable cleanup and abandoned tabs. Client state is memory-only. Downloads use authenticated relative API URLs and forced attachment headers. Client-side file count/size validation is feedback only; the backend independently enforces 1–5 nonempty files of at most 50 MiB each.

TanStack Query keys start with the domain (announcements/documents/calendar/links/mail/admin/session). Mutations invalidate domain data and dashboard aggregates where appropriate. Version values travel back on content writes and deletes; 409 errors require reloading, not blind overwrite. Forms preserve error messages and disable duplicate submission while pending. Mail PATCH sends only the changed read/important field; this avoids overwriting another flag from stale list data. Manual unread is not immediately undone by the open-message effect; it is marked read only after another opening.

### Administrator mail forwarding

`MailForwardingPanel.tsx` is a separate section of `MailAdminPage`. `GET /admin/mail/forwarding` returns `{enabled, available, enabledAt, version, counts: {pending, sending, sent, failed, uncertain, cancelled}, lastError}`. `PATCH` at the same path accepts `{enabled, version}` and returns the updated status. The existing `/admin/mail/status` and IMAP operations are unchanged. The backend owns administrator authorization, the default-off setting, cutoff selection, durable outbox and recipient selection; the browser never constructs a mail recipient list or sends SMTP.

The query key is `['admin', 'mail', 'forwarding']`; it refreshes every 15 seconds with an abort signal. A mutation cancels an earlier status request before sending, then publishes the returned DTO and invalidates that exact query. Writes explicitly disable retries and use the displayed version. Any write error locks the toggle until the administrator successfully refreshes the status, avoiding an automatic second toggle after a lost response. A failed refresh retains that lock. A query error also blocks toggling stale state. Disabling remains possible if forwarding is already enabled but server mail configuration has become unavailable. Success wording describes the saved setting, not delivery of any particular message.

The server's `available` flag means mail is enabled and credentials are configured/readable, not that Gmail SMTP has been tested. Its `sent` counter is displayed as **Accepted by Gmail**, with a delivery limitation beside the counts. Uncertain acceptance has separate wording and no automatic resend control. The panel maps the backend's closed set of safe `lastError` codes to English descriptions and displays that recognized code for operator troubleshooting; unknown codes become a generic notice, never raw SMTP exception details. The last reported issue can be historical even after other deliveries succeed. Existing IMAP connection testing does not prove outgoing delivery.

UI copy explains future-only forwarding, automatic inclusion of newly Active accounts, imported attachments, separate private recipient copies, Active rechecking, queued cancellation and in-flight limits. `enabledAt` is interpreted as UTC and displayed with an explicit Europe/Budapest timezone. Further delivery policy and recovery behavior live in the backend mail documentation. Never silently turn forwarding on after migration or infer recipients from a cached member list.

## Time and attribution

Activity timestamps, including document/comment creation and calendar createdAt/updatedAt, are UTC values from the backend. Calendar startsAt/endsAt are Europe/Budapest wall times and must not pass through the generic UTC date formatter. The same entered classroom time is displayed regardless of the viewer's machine timezone. All-day ends are exclusive in the API; the date editor presents the corresponding human-readable date range. Null-end deadlines are valid point-in-time entries. See `docs/COMMUNITY.md` and backend `docs/COMMUNITY.md` for date examples and limitations.

The backend returns authorId/authorName and owns creation attribution. Controls depend on the current user being the author or an admin, but all mutations repeat those checks server-side. Moderator edits preserve original authorship. Legacy links with no recorded author display Original content; migration does not invent an author.

Admin audit has separate named activity and API request views. The latter shows method, route template, response status and duration. Full timestamps display in Europe/Budapest. Credentials, cookies, raw query strings and content bodies are excluded by backend logging, not merely hidden by the UI.

The `User` DTO also has nullable `lastLoginAt`, a UTC ISO timestamp (the backend can omit the `Z`). Members and Applications display it with `Intl.DateTimeFormat('en-GB', {dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Europe/Budapest'})` and a semantic `<time>` element. The column explicitly names the timezone. Null displays `No sign-in recorded`, which does not claim that a historical sign-in never occurred. It records successful authentication, not activity, refreshes or password resets. The backend handles historical backfill and success-only persistence.

## UI decisions

Navy shell, warm neutral content area, muted orange accents, system fonts, compact aviation instrument illustration in CSS. No paid assets, external fonts, tracking, stock photos or official university logos. Brand is text-based BME PILOTS / CLASS OF 2026 and clearly labeled unofficial. English aviation micro-labels complement English controls/content. Navigation collapses below 720px, tables scroll horizontally, content grids stack. Reduced-motion preference is respected. Dialogs use native dialog focus management, forms have visible labels, icon-only controls have accessible names, and the layout provides a skip link.

## Content security

Markdown does not allow raw HTML; remote images are blocked and links use noopener/noreferrer. Document descriptions/comments are untrusted member content and never rendered as raw HTML. Email HTML is backend-sanitized and rendered only in a sandbox iframe without scripts/same-origin access. The iframe adds CSP forbidding network resources, forms and images. Document files and mail attachments download through a cookie-authenticated API, never a public filesystem URL. Uploaded files are not previewed or executed by the app. No remote image/avatar trackers are loaded.

## Extension recipe

Create a new feature directory and typed DTOs; use the shared API client; add a route to app/App and, when appropriate, navigation. Prefer domain query hooks once repeated calls justify extraction. Do not put feature code in shared just to avoid a local file. Any API change must be documented in backend/docs/API.md and mirrored in frontend DTOs. Add loading/empty/error states and meaningful tests; update STATUS and README.

## Current tradeoffs

Feature screens initially co-locate their query/form logic; extract components/hooks as screens grow. One stylesheet contains grouped tokens, shell and component styles to make the initial design coherent. No dedicated UI component framework or rich text editor. Offset pagination mirrors current backend limits. PortalName is currently persisted/configured, while the brand wordmark stays fixed to the BME Pilots identity.

Public HTTPS/Cloudflare and automatic VM updates are configured in the sibling deployment repository; consult its status for actual activation. The per-file upload flow and restricted proxy trust are implemented here. Separate backend runtime/migration database credentials, coordinated encrypted offsite backups and restore rehearsals are operational concerns; the frontend image does not provide them.

## Exam prep — API contract 5

The new Exam prep area provides 38 original engineering exercises, an interactive circuit explorer, Learn/Practice/Mock exam flows and private saved results. Backend Flyway V11 owns study-attempt storage; Docker MariaDB and existing backups are reused. See `STUDY.md` for source analysis, ownership, grading, extension and operational details. Local implementation does not imply deployment; consult STATUS for evidence.

The `/study` route resolves a subject → midterm → topic hierarchy from query parameters. Shared card and breadcrumb components render each selection level; the sidebar always links to the subject index. Contract 5 contains one engineering bank, explicitly mapped to First midterm in `curriculum.ts`. Topic cards come from actual exercises, with a Full midterm review option. Topic selection filters exercises and lesson cards; the mock exam retains the complete reported midterm blueprint. Workspace state resets when its subject/version/midterm/topic key changes, while saved attempts remain server-owned. This UI-only navigation change does not alter API compatibility labels or require a migration. Future multi-midterm support must extend backend catalog/progress ownership before exposing additional banks; see STUDY for the extension boundary.

## Shared mail moderation — API contract 6

MailPage reads `importantForEveryone` and `moderationVersion` from list/detail DTOs. Admin-role users see shared importance and deletion actions in the opened-message toolbar; ordinary users see badges only. Personal star controls continue to call the per-user state endpoint. The backend remains authoritative for role/ACTIVE/CSRF checks. Deletion uses a confirmation explaining its portal-only scope and forwarding limits.

Mutations include the detail's current version, disable duplicate writes and never auto-retry. A stale, network or other error locks moderation until the explicit Refresh mail action succeeds. Success cancels in-flight cached mail reads, invalidates mail/dashboard state, and clears the selected deleted message. List/detail poll every 30 seconds; a failed detail refetch hides cached body content. This is eventual UI refresh, not a push or recall system. Submitted downloads and already sent emails cannot be recalled.

Shared flags are message-level and automatically apply to new users; no bulk per-user mutation is performed. Flyway V12 and the backend's contract 6 enforce soft deletion and deduplication. Client requires contract 6, while the backend supports 1–6. See backend docs/MAIL.md for retained bytes, locking and retry semantics.

Study contract 7 adds owner-only per-exercise progress from all saved current-version results. StudyPage renders completion/best-score badges and totals the selected topic's best points without counting retries twice. Next Task follows the current exercise list, resets session answers and focuses the new heading; final tasks do not wrap. progress.ts normalizes explicit UTC and legacy history timestamps without double-appending Z. No localStorage or new persistence schema is used. See STUDY for score/history semantics.

## Mechanics bank and diagrams — contract 8

Midterm cards now use server-supplied bank metadata (with the original first-bank fallback). Workspace and progress-cache keys include midterm/version; mechanics progress requests carry subjectId/midtermId. Difficulty filtering, weighted best-score totals, per-task completion and Next Task use the selected bank. Mechanics papers use published IDs and ordered task lists; submission sends midtermId/paperId, with no browser-side scoring.

MechanicsVisual renders typed SVG beam/spring schematics and learner-driven histogram, N/V/M and x/v/a charts. Plot values come only from given metadata or current answers; solution diagrams use returned saved result fields after grading. Unknown/invalid entries leave gaps, wrong-dimension unit suffixes are rejected for preview, and motion position curves use Hermite interpolation with the stated boundary velocities. SVGs have text alternatives and expandable numeric tables. Browser layout/accessibility verification is separate from component tests. See STUDY_MIDTERM_2.

## Chemistry study modules

API contract 9 adds subject `chemistry` / midterm `1`, structured lesson modules, four additional bounded answer kinds and a server-validated 15/20-plus-one mock blueprint. The backend owns original generated content and grading; React owns retrieval prompts, confidence, schematic diagrams and practice flow. Subject/midterm/version scoping separates Chemistry from both Engineering banks. V11/V13 attempt snapshots and normal SQL backups are reused without a migration. `lastAttemptAt` adds a UTC per-task review date. Reflection/confidence/unfinished responses remain transient browser state. See [STUDY_CHEMISTRY](STUDY_CHEMISTRY.md).

## Dedicated Chemistry ABCD practice — 2026-11-27

Added 60 new intermediate single-best-answer questions, five per lecture, under stable `chem-abcd-{lecture}-{number}` IDs. Each has four distinct options, one correct key and a reasoning explanation. Situational interpretation, misconceptions and short quantitative reasoning replace implausible distractors. The Chemistry catalog now contains 184 tasks; all previous 124 tasks and saved results remain unchanged.

Chemistry's separate **ABCD practice** tab filters these questions by the selected topic; **Full midterm review** exposes all 60. Start the set or choose a question, evaluate each answer, then use Next Task. Native radio options display A/B/C/D; wire values remain the exact option strings. Each evaluated answer is a standard one-task PRACTICE attempt, with existing private history, Completed and collected best points. This is a sequential practice set, not a new 60-answer mock submission. Existing mixed mocks keep their original theory pool and format.

Contract10 coordinates availability of the new content and frontend tab; no API payload or schema change. Catalog version stays chemistry-2026-v1 because this is an additive bank extension with unchanged old grading. `scripts/chemistry_abcd.py` owns the authored questions; the existing generator appends them using a separate RNG so earlier option orders do not change. Regenerate JSON with Python and maintain this source alongside it. SQL backups already cover saved answers; no new infrastructure is needed. Verification and rollout evidence follows below.

## Chemistry slide refresh — 2026-11-28

Chemistry module metadata now links inline exerciseIds and end-of-lesson practiceIds. ChemistryLearn reuses its retry-safe Checkpoint flow and shows returned solution steps only after grading. MathText parses explicit authored math delimiters and Formula renders bounded, untrusted KaTeX HTML+MathML; ordinary text stays React-escaped. ChemistryCalculationVisual owns six new conceptual SVGs. See [refresh architecture and QA](STUDY_CHEMISTRY_REFRESH.md).

## Chemistry retake preparation (2026-12-12)

Chemistry midterm 2 adds bilingual English/Hungarian preparation, 39 observed and 26 new MCQs, 10 calculations and five 13+2 mock papers. Theory uses +2/−1/0 scoring; existing banks/progress are preserved. See [retake architecture and evidence](STUDY_CHEMISTRY_RETAKE.md). API contract 12; no database migration.

## Aviation reader and exam preparation

AviationStudy composes a one-page reader with private server state and an exact-source exam runner. AviationDiagram supplies labelled SVG models and protected original figures. Book checks are formative; original tasks use server grading, idempotent submission and existing progress. State conflicts retain drafts; no credentials or private notes enter localStorage. See [STUDY_AVIATION.md](STUDY_AVIATION.md). Contract13 requires backend1–13/V14.

## Chemistry retake calculations (2026-12-16)

Chemistry midterm 2 now has 103 tasks including 38 calculations and six 40-point papers. Open [Calculations](https://bmepilots2026.com/study?subject=chemistry&midterm=2&section=calculations) or the [Formula sheet](https://bmepilots2026.com/study?subject=chemistry&midterm=2&section=formulas). EN/HU applies within the retake. Contract 14 coordinates the catalog and interface. No schema migration. See [retake guide](STUDY_CHEMISTRY_RETAKE.md).

RetakeFormulas uses the formula family key to associate brief reference equations with bilingual rationale and unit rows from retake-guides.ts. Only the server supplies worked numbers after grading. No new request fields, persistence or permissions are needed.

## Aviation language selection

The study route delegates this midterm to AviationStudy. Its local language context selects paired content from API contract 15, with English fallback. Language is presentation state. Stable component keys and canonical answer values keep question drafts and reading state independent of the selected language. See [Aviation](STUDY_AVIATION.md).
