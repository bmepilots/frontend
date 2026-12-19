# BME Pilots 2026 · Frontend

English React/TypeScript community portal for the unofficial BME Professional Pilot class of 2026. Future domain: bmepilots2026.com. Designed for desktop and mobile, with an integrated admin area. No university systems are integrated. The static container deployment targets a private Ubuntu VM; canonical configuration lives in `../db/deploy`. See `docs/STATUS.md` for actual deployment and verification evidence.

## Local start

Prerequisites: Node 22.12+, sibling backend at 127.0.0.1:8080, Docker MariaDB started from `../db`.

```
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. Vite binds loopback only and proxies `/api` to the backend, preserving same-origin cookies. Use this exact host consistently (do not mix localhost and 127.0.0.1 cookies). If port 5173 is occupied, Vite fails rather than silently changing ports.

Start the backend with `pwsh -File scripts/dev.ps1 -Bootstrap` on first run; read its local `.local-admin.env` for the random admin credentials. They must never enter frontend source or VITE variables. Registration is initially closed and can be opened in Admin → Settings.

## Available screens

- Login/registration and approval acknowledgement.
- Dashboard with announcements, recent shared documents, upcoming calendar entries, useful links and your unread mail count.
- Shared Documents: every active member can publish a description and 1–5 files (up to 50 MiB each, displayed as 50 MB), download files and discuss posts in comments. Files upload one at a time with progress by file and retry support before the post is published. Authors are shown; authors and admins can edit/delete their entries. Admins can moderate all entries.
- Calendar: member-created exams, events and homework deadlines with month/agenda views, date selection, type filters, all-day entries and author attribution. Times use Europe/Budapest.
- Useful links: every active member can add links; owners/admins can edit/delete. Category management remains admin-only, with General available as an initial category.
- Shared inbox with search, unread filter, message view, attachment downloads and personal read/important state. Successfully opening a message marks it read; manually marking it unread persists until it is opened again.
- Admin overview, registrations, users, announcements, documents, calendar, links, mail connection, settings and separate activity/API request log views.
- Admin → Members shows each member's last recorded successful sign-in in Europe/Budapest. Reset password lets an administrator set and confirm a 12–128-character password for any listed account, without changing its status or role. The affected account's sessions are revoked; resetting your own password returns you to sign-in. No password email is sent.
- Admin → Email connection includes an **Automatic email forwarding** panel. An administrator can enable or disable copies of new shared-inbox messages for all Active members and inspect actual per-recipient delivery counts. Newly approved or reactivated members automatically join future mail; no recipient list is maintained in the browser.
- `/account` for password changes (successful change revokes sessions).

No fake messages, dates, schedules or external account connections are seeded. Empty states are intentional until members contribute content or mail is configured. Source defaults leave Gmail disabled; the current workspace has a configured backend-only connection, documented in the backend. The Gmail-disabled state is explained in the admin screen.

Knowledge base navigation has been replaced by Shared Documents. Old `/knowledge/*` and `/admin/knowledge/*` URLs redirect to the corresponding document area. Backend migration V5 preserves existing articles as text-only posts; only newly created posts require files. Neither legacy knowledge data nor existing development data is reset.

## Commands

- `npm run dev`: local Vite server.
- `npm run build`: strict TypeScript check and production bundle (does not deploy).
- `npm run lint`: ESLint/React hook checks.
- `npm run test`: unit tests.
- `npm run format`: apply the committed Prettier style; `npm run format:check`: verify it.
- `npm run preview`: locally serve a built bundle; API proxy is a development-server feature, so normal full-stack use is `npm run dev`.

## Admin password resets and sign-in history

In Admin → Members, choose **Reset password** on the intended account. The dialog identifies the member by name and email, requires the same new password twice, and submits the member's current version. Passwords must have 12–128 characters and cannot consist only of whitespace. Closing the dialog discards the entered values; submission immediately clears both fields. A failed request therefore requires re-entry. The pending request cannot be submitted twice or dismissed through the dialog controls. A stale-version conflict refreshes the list and requires closing and reopening the form to review the current member before retrying.

Share the new password privately with the intended member: this action does not email it or activate an inactive account. Existing sessions for that account are revoked, while an administrator resetting somebody else's account remains signed in. A self-reset clears the frontend session and private cached content, then opens the login page with a success notice. Passwords are sent only in the protected API request; they are not saved in React state, TanStack Query mutation variables, browser storage or success messages.

The **Last sign-in (Europe/Budapest)** column displays the most recent recorded successful authentication, including time. It is not a last-activity or online-status indicator. UTC API values are rendered in en-GB format using Budapest's daylight-saving rules regardless of the viewer's computer timezone. Missing values display **No sign-in recorded** because historical data may be incomplete. These member-management features were introduced in API contract `3`; the complete frontend now requires contract `5` for exam preparation, including the earlier mail-forwarding contract. The deployment updater checks the image label before rolling out this frontend.

## Shared inbox forwarding

Forwarding starts **disabled**. In **Admin → Email connection**, choose **Enable forwarding** after Gmail is configured on the server. The server uses its existing mailbox credentials; the browser receives no Gmail password. This setting is independent of the IMAP synchronization controls. Mail availability indicates configuration only, and **Test connection** checks IMAP, not outgoing SMTP or delivery to a member's inbox.

Only eligible incoming messages received after enabling are forwarded. Old inbox contents and mail received while forwarding was disabled are not backfilled. Every currently Active member is included automatically when a new message is imported, including newly approved or reactivated accounts, with membership checked again before sending. Each member receives a separate copy, including imported attachments, without disclosing the other members' recipient addresses. The shared mailbox is excluded as a recipient; ordinary incoming mail sent manually from that account is eligible. Application-forwarded copies, automatic replies and bounces remain excluded by the backend.

**Disable forwarding** cancels queued copies; a copy already being sent cannot be recalled. Re-enabling starts a new cutoff and does not replay cancelled messages. Counters represent recipient copies: **Accepted by Gmail** means the SMTP server accepted the message, not proof that it reached the inbox. **Delivery uncertain** means acceptance could not be confirmed; these attempts are not automatically repeated, to avoid duplicate copies. Failed or uncertain delivery needs operator review using the backend runbook. This page has no resend action.

The panel refreshes its status every 15 seconds and exposes a manual refresh. Each settings write includes the displayed version. A conflict, network error or other failed save locks further changes until an explicit refresh succeeds, because the earlier request might already have changed the server. There is no automatic write retry. Controls prevent duplicate submissions; an unavailable connection blocks enabling but still permits disabling an already enabled setting. The frontend requires backend API contract `4` for these controls.

All-zero counters can mean the backend has not queued any eligible incoming message, rather than a stuck screen or SMTP failure. Check the backend mail runbook before repeatedly toggling the setting: each re-enable changes the cutoff, and neither refreshing nor re-enabling resends existing mail. Backend versions before the October 12 shared-sender correction incorrectly skipped all messages originating from the shared account.

## Ubuntu VM container deployment

`Dockerfile` builds the Vite bundle with Node 24.15.0 and serves the compiled files through Caddy 2.10.2. No Vite development server runs in the runtime image. `Caddyfile` preserves same-origin sessions by proxying `/api/*` to the internal `backend:8080` service without stripping the path. Other routes fall back to `index.html`, allowing direct navigation to React routes. Static responses use `Cache-Control: no-cache` so browsers revalidate after application updates; API responses retain backend cache controls. Baseline response headers disable content sniffing and unused browser capabilities.

The gateway request limit remains exactly `263192576` bytes (251 MiB) for compatible older clients. The current frontend sends a separate multipart request for each file (at most 50 MiB plus overhead), then publishes a small JSON payload referencing the staged uploads. This fits Cloudflare's 100 MB request ceiling even when a post contains five files. A failed file transfer can be retried without resending completed files; cancellation discards completed stages on a best-effort basis, with backend expiry as a fallback. See `docs/COMMUNITY.md` for retry and ambiguous-publication handling.

`CADDY_TRUSTED_PROXY` names the single trusted tunnel connector IP/CIDR; it defaults to loopback, not every private network. The Cloudflare deployment override sets the connector's fixed Docker address. Caddy accepts `CF-Connecting-IP` only from this peer and overwrites the backend's `X-Forwarded-For` with the validated client IP while removing alternative client-IP headers. The backend must trust only Caddy's fixed internal address. Never expose the gateway directly on a public host port or broaden proxy trust to all callers. The canonical deployment guide documents the exact network assignments.

The canonical [`../db/deploy`](../db/deploy/README.md) stack replaces the earlier unversioned deployment draft. Its base publishes no host ports. `compose.loopback.yml` exposes only VM `127.0.0.1:8088` for an SSH-forwarded HTTP preview and sets the backend's `COOKIE_SECURE=false` for this mode. Database and backend ports remain unpublished. Public HTTPS through Cloudflare must use Secure cookies and omit the HTTP preview override. Cloudflare configuration, automatic updates, storage preparation, startup health checks and persistent data under `/srv/bmepilots` are owned by the db deployment scripts; consult their status for actual activation.

## Continuous integration and image publication

`.github/workflows/ci.yml` is configured to run `npm ci`, tests, lint, formatting verification and the production build on pull requests and pushes to `main`, then build the Docker image. A successful `main` run is configured to publish `ghcr.io/<owner>/frontend:<commit-sha>` plus the moving `:main` tag using the workflow's short-lived `GITHUB_TOKEN`. Use the published digest as the immutable deployment reference; tags can move. See `docs/CI.md` for workflow and registry details. Workflow configuration is not proof of a completed GitHub run or published image; consult `docs/STATUS.md` for verified results. The workflow does not deploy to the VM.

## Documentation discipline

Read `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/COMMUNITY.md` and `docs/TESTING.md`. Update `docs/STATUS.md` on every change with features, actual checks and limitations. Update this README for setup changes, architecture for cross-cutting choices and backend API docs for contract changes. All three sibling repositories have independent histories; do not add a parent Git repository.

## Exam prep — API contract 5

Exam prep starts with clickable **subject → midterm → topic** cards. Choose Basics of (Mechanical) Engineering, First midterm, then a topic or Full midterm review. The study room provides 38 original engineering exercises, an interactive circuit explorer, Learn/Practice/Mock exam flows and private saved results. Topic selection filters practice and notes; mock exams cover the full midterm. Breadcrumbs and URL-based selections support back navigation and direct links. Backend Flyway V11 owns study-attempt storage; Docker MariaDB and existing backups are reused. See `docs/STUDY.md` for source analysis, ownership, grading, extension and operational details. Consult STATUS for verified deployment evidence.

## Shared mail moderation

Admins can open any message in Shared inbox and mark it important for everyone, remove its shared importance, or delete it for everyone after confirmation. A shared importance badge appears in the list and message view for all members. Personal stars and read flags remain independent. Deletion affects the portal inbox only: Gmail stays unchanged, queued forwarding is cancelled, and copies already sending/delivered cannot be recalled. Deleted content is retained internally for deduplication and backup consistency, not permanently erased. The visible inbox/detail refresh every 30 seconds. The matching backend must support API contract 6.

Exam prep task cards now show **Completed**, best scores and a collected-points summary. Repeated attempts count each task's best score once; mock answers also contribute. **Next Task** continues within the selected topic after evaluation. History dates use explicit UTC input and Europe/Budapest display. See docs/STUDY.md for contract 7 and catalog-version scope.

## Second engineering midterm — contract 8

Exam prep now includes a separately selectable Second midterm with 36 original mechanics exercises: 24 focused drills and 12 composite tasks, arranged into three sample-style mock papers of four tasks × 25 points. Measurements, beam statics, motion and springs each have dedicated topics, notes and Foundation/Developing/Challenge practice. The 38 first-midterm electrical exercises and saved results remain available. Progress, best points and history are scoped to the selected midterm; Completed and Next Task remain supported. See [STUDY_MIDTERM_2.md](docs/STUDY_MIDTERM_2.md) for source analysis, numerical conventions, contracts and extension guidance.

## Chemistry exam preparation — contract 9

Exam prep now includes Chemistry: twelve approximately ten-minute original lessons, 72 theory questions, 24 varied checkpoints and 28 numerical problems. Mocks contain 15 or 20 theory questions plus one multi-step calculation from twenty lecture-example variants. Both Engineering midterms remain available. Saved scores reuse private study attempts; no database migration or new service is needed. See [Chemistry documentation](docs/STUDY_CHEMISTRY.md) for content, implementation and maintenance, and STATUS for verified release state.

## Dedicated Chemistry ABCD practice — 2026-11-27

Added 60 new intermediate single-best-answer questions, five per lecture, under stable `chem-abcd-{lecture}-{number}` IDs. Each has four distinct options, one correct key and a reasoning explanation. Situational interpretation, misconceptions and short quantitative reasoning replace implausible distractors. The Chemistry catalog now contains 184 tasks; all previous 124 tasks and saved results remain unchanged.

Chemistry's separate **ABCD practice** tab filters these questions by the selected topic; **Full midterm review** exposes all 60. Start the set or choose a question, evaluate each answer, then use Next Task. Native radio options display A/B/C/D; wire values remain the exact option strings. Each evaluated answer is a standard one-task PRACTICE attempt, with existing private history, Completed and collected best points. This is a sequential practice set, not a new 60-answer mock submission. Existing mixed mocks keep their original theory pool and format.

Contract10 coordinates availability of the new content and frontend tab; no API payload or schema change. Catalog version stays chemistry-2026-v1 because this is an additive bank extension with unchanged old grading. `scripts/chemistry_abcd.py` owns the authored questions; the existing generator appends them using a separate RNG so earlier option orders do not change. Regenerate JSON with Python and maintain this source alongside it. SQL backups already cover saved answers; no new infrastructure is needed. Verification and rollout evidence follows below.

## Chemistry slide refresh — 2026-11-28

Chemistry Learn now displays locally bundled KaTeX formulas with accessible MathML, numerical/ABCD checks during reading, and expandable lecture calculation cards with worked steps after evaluation. Six new SVGs explain calculation setups. About ten minutes covers core reading; allow extra time for calculations. See [Chemistry refresh guide](docs/STUDY_CHEMISTRY_REFRESH.md). Requires backend contract 11; no new service.

## Chemistry retake preparation (2026-12-12)

Chemistry midterm 2 adds bilingual English/Hungarian preparation, 39 observed and 26 new MCQs, 10 calculations and five 13+2 mock papers. Theory uses +2/−1/0 scoring; existing banks/progress are preserved. See [retake architecture and evidence](docs/STUDY_CHEMISTRY_RETAKE.md). API contract 12; no database migration.

## Aviation reading room

Exam prep → Basics of Aviation & Meteorology → Course preparation opens a 96-page visual textbook and 120 original source exercises. Includes saved notes, bookmarks, review dates and four exact source papers. Requires API contract13; see [Aviation guide](docs/STUDY_AVIATION.md).

## Chemistry retake calculations (2026-12-16)

Chemistry midterm 2 now has 103 tasks including 38 calculations and six 40-point papers. Open [Calculations](https://bmepilots2026.com/study?subject=chemistry&midterm=2&section=calculations) or the [Formula sheet](https://bmepilots2026.com/study?subject=chemistry&midterm=2&section=formulas). EN/HU applies within the retake. Contract 14 coordinates the catalog and interface. No schema migration. See [retake guide](docs/STUDY_CHEMISTRY_RETAKE.md).

Chemistry retake calculations now explain the choice of formula, define each symbol with units and show the arithmetic after grading. The standalone formula sheet stays compact. See [retake authoring](docs/STUDY_CHEMISTRY_RETAKE.md).

### Bilingual Aviation midterm

Open Exam prep → Basics of Aviation & Meteorology → Midterm 1. Select **Magyar** for the Hungarian textbook, exercises, mock papers and review. Switch back to **English** for the original wording. Both use the same progress and answers. See [Aviation](docs/STUDY_AVIATION.md) for the contract and source material.
