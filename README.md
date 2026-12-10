# EventHive

EventHive is a full-stack event management and registration platform for organizations. An organization can create an event, build its public landing page without code, choose what the registration form collects, define ticket categories and capacity, publish a readable public link, and manage every participant from one dashboard.

All registrations are free, so there is no payment gateway.

> **Project status: complete.** All core modules (1–9) and the cross-cutting UI/UX requirements are implemented end to end. The production client build succeeds and the server test suite passes with 9 of 9 tests. Bonus modules (10 and the bonus-marked items) were intentionally left out, as explained below.

## What is complete

| Assignment module | Status |
| --- | --- |
| 1. Organization registration and authentication | Complete: sign-up with logo, login, logout, JWT protection, bcrypt hashing, organization-scoped data. |
| 2. Organization dashboard | Complete: total events, active events, total registrations, upcoming and past events, recent registrations, create-event shortcut. |
| 3. Event creation | Complete: details, date and time, online/offline mode, venue or meeting link, organizer and contact details, banner and logo uploads. |
| 4. Landing page builder | Complete: hero heading, subheading, highlights and button text; About, Schedule, Speakers, Sponsors, Venue, FAQs and Contact sections; add, remove and reorder; live preview; colour, font, light/dark mode and button-style theme controls. |
| 5. Dynamic registration form builder | Complete: nine field types, required/optional flags, custom options, reordering, server validation and automatic rendering on the public page. |
| 6. Ticket categories and capacity | Complete: multiple categories, per-category seats, event-wide limit, registration window, remaining seats and automatic sell-out/closure. |
| 7. Publishing and public link | Complete: unique readable slug, public page without login, publish, unpublish, close and reopen registrations. |
| 8. Participant registration | Complete: saved answers, unique registration ID, ticket category, confirmation page, confirmation email, duplicate prevention, transaction-safe seat allocation and rate limiting. |
| 9. Event management dashboard | Complete: registration totals, per-category counts, seats remaining, participant details, search by name/email/phone, ticket and date filters, CSV export, edit/publish/close/delete actions. |
| 10. Admin panel (bonus) | Skipped: optional bonus module, not required by the brief. |
| 11. UI and UX | Complete: responsive layouts, loading skeletons, empty states, field-level errors, accessible labels and mobile-friendly navigation. |

### Features completed

- Organization sign-up, login, logout, JWT sessions and organization-scoped access control enforced on the server.
- Dashboard with event and registration totals, upcoming/past events, recent registrations and a create-event shortcut.
- Full event CRUD with banner/logo uploads, online/offline mode, venue or meeting link, organizer and contact details.
- No-code landing-page builder with seven section types, reordering, live preview and theme controls (template, colour, font, light/dark mode, button style).
- Dynamic registration form builder with nine field types, required flags, custom options and server-side validation.
- Multiple ticket categories with per-category and event-wide capacity, registration windows, remaining-seat display and automatic closure.
- Unique readable public slug, publish/unpublish/close/reopen actions and a public page that needs no login.
- Transaction-safe participant registration with a unique registration ID, saved answers, duplicate prevention, confirmation page, confirmation email and rate limiting.
- Participant management with per-category stats, search, filters, pagination, expandable full details and CSV export.
- UI polish across the app: responsive layouts, loading and empty states, inline validation messages and keyboard-accessible controls.

### Features skipped

Bonus items that are intentionally **not** included:

- Platform admin panel (Module 10).
- QR-code ticket download.
- Drag-and-drop section ordering (accessible up/down buttons are used instead).
- Additional landing-page templates beyond the default template.
- Registrations-over-time charts.
- File-upload registration fields.

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Client | React 18 + Vite | Component-based UI, fast development server and a small production build. |
| Styling | Tailwind CSS | Responsive utility classes without maintaining a separate CSS system. |
| Routing | React Router | Protected organization routes and public event routes. |
| HTTP | Axios | One API client with auth and forced-logout interceptors. |
| Server | Node.js + Express | Small, readable REST API with familiar middleware. |
| Database | MongoDB + Mongoose | Events embed ordered sections, form fields and ticket categories, which keeps each page in one document and makes reordering simple. |
| Authentication | JWT + bcrypt | Stateless API sessions and hashed passwords. |
| Uploads | Cloudinary + multer | Hosted banner and logo images. |
| Email | Nodemailer + SMTP sandbox | Registration confirmation emails without a production mail provider. |
| Validation | Zod | One schema per request validates and normalizes server input. |
| Tests | Node test runner + mongodb-memory-server | API integration tests without touching a real database. |

## Run locally

Use Node.js 22 or 24, npm, Git and MongoDB.

### 1. Start MongoDB

Registration uses a MongoDB transaction. Use Atlas, or run a local single-node replica set. For a fresh local database:

```powershell
New-Item -Type Directory -Force "$env:LOCALAPPDATA/EventHive/db"
mongod --replSet rs0 --bind_ip 127.0.0.1 --port 27018 --dbpath "$env:LOCALAPPDATA/EventHive/db"
```

Leave that terminal running, then initialize the set once from another terminal:

```powershell
mongosh "mongodb://127.0.0.1:27018" --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27018'}]})"
```

Set `MONGO_URI` in `server/.env.local` to:

```text
mongodb://127.0.0.1:27018/eventhive_local?replicaSet=rs0
```

A standalone MongoDB on port 27017 works for browsing and editing, but new registrations need a replica set because seat allocation uses a transaction.

### 2. Environment files

The repository ignores the private files. On a fresh clone, create them from the examples:

```powershell
foreach ($mode in 'local', 'demo', 'production') {
  foreach ($app in 'server', 'client') {
    if (!(Test-Path "$app/.env.$mode")) {
      Copy-Item "$app/.env.example" "$app/.env.$mode"
    }
  }
}
```

Server settings: `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `CORS_ORIGINS`, `TRUST_PROXY`, `CLOUDINARY_*` and `SMTP_*`. Client settings: `VITE_API_URL` and `VITE_DEV_PORT`. Local defaults use API port 5000, client port 5173 and the database `eventhive_local`.

`VITE_API_URL` is the single place the frontend reads the API address. It must match the server `PORT`: locally `http://localhost:5000/api`, and in a deployment the public API origin plus `/api`. The value is baked into the build, so set it before running `npm run build` on the hosting platform.

`CLIENT_URL` is the canonical frontend origin used for public event links. `CORS_ORIGINS` is a comma-separated list of every browser origin allowed to call the API. It must include both the production frontend URL and the local development URL (`http://localhost:5173`). `TRUST_PROXY` should be `true` (or the number of proxy hops) behind a hosting reverse proxy and `false` for direct local access.

On a hosting platform the `.env.*` files are optional: the server also reads variables injected directly by the platform. A file is only required when running locally without exported variables.

`APP_ENV` selects the file, and the npm scripts set it for you:

| Command | `APP_ENV` | File loaded |
| --- | --- | --- |
| `npm run dev` | `local` | `server/.env.local` |
| `npm run demo` | `demo` | `server/.env.demo` |
| `npm run start` | `production` | `server/.env.production` |
| `npm run seed` | `local` | `server/.env.local` |

Variables already defined in the shell or deployment platform take precedence over the file. The server reads and validates the file before it connects to MongoDB, and it will not start listening if the database connection fails.

Never commit a real `.env` file. Only the two `.env.example` files belong in Git.

### 3. Install and run

In the first terminal:

```powershell
cd server
npm ci
npm run dev
```

In the second terminal:

```powershell
cd client
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API health check is [http://localhost:5000/api/health](http://localhost:5000/api/health).

### 4. Load demo data

With MongoDB running and the server environment configured:

```powershell
cd server
npm run seed
```

This creates or refreshes one demo organization, a published event with all seven landing-page sections, three ticket categories, extra form fields and three sample participants.

| Account | Email | Password |
| --- | --- | --- |
| Demo organization | `demo@eventhive.test` | `Demo1234` |

There is no platform admin account because the admin panel is a bonus item that was not built.

The public demo event is available at `/event/demo-techfest-2027` after seeding.

### 5. Run the tests

```powershell
cd server
npm test
```

The tests start isolated MongoDB instances through `mongodb-memory-server-core`; the registration test uses a replica set so its transaction path is covered. On Windows, the first run downloads a MongoDB binary. To reuse an installed binary, set `MONGOMS_SYSTEM_BINARY` to the absolute path of `mongod`:

```powershell
$env:MONGOMS_SYSTEM_BINARY = 'C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe'
npm test
```

The suite currently runs **9 tests with 0 failures**, covering authentication, dynamic form validation, registration transactions and concurrency, visibility and capacity rules, participant search/filter/pagination, CSV export, theme persistence and cross-organization access denial.

### 6. Verify the production build

```powershell
cd client
npm run build
```

The build completes with no errors and writes the static bundle to `client/dist`.

## Deliverables

| Deliverable | Status |
| --- | --- |
| GitHub repository | Source is committed in this repository with a step-by-step commit history. |
| README | This document: overview, stack rationale, setup, schema, credentials, completed/skipped features, assumptions and limitations. |
| `.env.example` files | Present in `server/` and `client/`; real `.env.*` files are ignored by Git. |
| Test credentials | Demo organization: `demo@eventhive.test` / `Demo1234` (created by `npm run seed`). No admin account because the admin panel is a bonus item that was not built. |
| Live deployment | Not included; the app is verified locally with the steps above. |
| Demo video | Not included; the walkthrough flow is covered by the setup steps and demo seed data. |

## Troubleshooting startup and MongoDB

The server connects to MongoDB before it starts listening. On failure it prints the sanitized reason (credentials in the URI are masked), exits with a non-zero code, and never opens the port.

**`querySrv ECONNREFUSED` or `ESERVFAIL` for an Atlas `mongodb+srv://` URI**

Node may inherit a loopback DNS server (for example `127.0.0.1` from a VPN or proxy adapter) that refuses SRV queries. The server detects this and retries the SRV lookup with `DNS_SERVERS` (default `1.1.1.1,8.8.8.8`) for that process only. Override it in the environment file when your network requires different resolvers:

```text
DNS_SERVERS=1.1.1.1,8.8.8.8
```

**`MongooseServerSelectionError`, `tlsv1 alert internal error`, or an IP/whitelist message**

This is almost always external Atlas configuration, not application code:

1. Open [MongoDB Atlas](https://cloud.mongodb.com) and select the project that owns the cluster.
2. Under **Security → Network Access**, add the public IP of the machine running the server. For a quick test, `0.0.0.0/0` works but should be narrowed afterwards.
3. Confirm the cluster is running and not paused, and that the database user in **Security → Database Access** matches the username and password in `MONGO_URI`.
4. Wait a minute for the access-list change to apply, then run `npm run start` again.

The current public IP can be checked with `(Invoke-RestMethod https://api.ipify.org?format=json).ip`.

**`ECONNREFUSED` for a local `mongodb://` URI**

Start the local MongoDB service (`Get-Service MongoDB`) or correct the host and port in `MONGO_URI`. Registration needs a replica set or Atlas; see step 1.

**Timeouts on slow networks**

Both timeouts default to 10 seconds. Raise them in the environment file if needed:

```text
MONGO_SERVER_SELECTION_TIMEOUT_MS=20000
MONGO_CONNECT_TIMEOUT_MS=20000
```

Check the live database state at any time with `GET /api/health`, which returns `200` with `"database":"connected"` or `503` with `"database":"disconnected"`.

## Database design

The project uses three collections and embeds event-owned configuration in the Event document.

```mermaid
erDiagram
  ORGANIZATION ||--o{ EVENT : owns
  EVENT ||--o{ REGISTRATION : receives

  ORGANIZATION {
    ObjectId _id
    string name
    string email
    string phone
    string password
    string logo
    string description
    string role
    boolean isActive
  }

  EVENT {
    ObjectId _id
    ObjectId org
    string name
    string description
    string category
    Date date
    string startTime
    string endTime
    string mode
    string venue
    string meetingLink
    string status
    string slug
    Date registrationStart
    Date registrationEnd
    number maxRegistrations
    string banner
    string logo
    object organizer
    object contact
    array ticketCategories
    array formFields
    array sections
    object pageContent
    object theme
  }

  REGISTRATION {
    ObjectId _id
    ObjectId event
    ObjectId org
    string registrationId
    ObjectId ticketCategoryId
    string ticketCategoryName
    string fullName
    string email
    string phone
    object answers
    array fieldSnapshot
    string emailStatus
    Date createdAt
  }
```

Why embed ticket categories, form fields and landing sections:

- One event document fetches everything the builder and public page need.
- Ordered arrays make section and field reordering simple.
- Registrations stay small and reference the event; a field snapshot preserves the labels and types the participant actually saw.
- Event queries are always filtered by `org: req.org._id`, so another organization cannot read or edit them even with a guessed id.

Key indexes:

- `Organization.email` is unique.
- `Event.slug` is unique and sparse.
- `Registration.registrationId` is unique.
- `Registration` has a unique per-event email index, plus organization/event/date indexes for dashboard queries.

## API overview

All organization endpoints require `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an organization. |
| POST | `/api/auth/login` | Log in. |
| GET | `/api/auth/me` | Current organization. |
| GET/POST | `/api/events` | List or create events. |
| GET/PUT/DELETE | `/api/events/:id` | Read, update or delete an event. |
| GET/PUT | `/api/events/:id/tickets` | Ticket categories, capacity and registration window. |
| GET/PUT | `/api/events/:id/form` | Dynamic form fields. |
| GET/PUT | `/api/events/:id/page` | Hero, sections and theme. |
| POST | `/api/events/:id/publish` | Publish and create the slug. |
| POST | `/api/events/:id/unpublish` | Return to draft. |
| POST | `/api/events/:id/close` | Close registrations but keep the page. |
| POST | `/api/events/:id/reopen` | Reopen registrations. |
| GET | `/api/events/:id/stats` | Registration totals, category counts and seats remaining. |
| GET | `/api/events/:id/participants` | Search, filter and paginate participants. |
| GET | `/api/events/:id/participants/export` | Download the filtered participant list as CSV. |
| GET | `/api/public/events/:slug` | Public event page data. |
| POST | `/api/public/events/:slug/register` | Register a participant. |

## Assumptions and rules

- One organization account owns its events; there is no team or member model.
- Every event must keep the default **Full Name** and **Email** fields required. Email is the duplicate-detection and confirmation key.
- One email can register once per event. Email comparison is case-insensitive.
- Event dates and registration windows are date-only values interpreted in UTC. Times are stored as `HH:mm` strings.
- A draft or unpublished event returns not found publicly. A closed event still shows its page but disables registration.
- Each section type can appear at most once, with at most seven sections and 30 schedule/speaker/sponsor items or 20 FAQs.
- A ticket category that already has sold tickets cannot be deleted; set it inactive instead.
- Event-wide capacity and per-category capacity are both enforced. The lower remaining number wins.
- Registrations are committed before email delivery. A delivery failure keeps the registration and marks `emailStatus` as failed.
- Section text is stripped of HTML on the server and rendered as text, never with `dangerouslySetInnerHTML`.
- Speaker photos and sponsor logos are URL fields. Only event banners and logos use the upload pipeline.

## Known limitations

- Local registration requires a replica set or Atlas, as described above.
- No admin panel, QR ticket, drag-and-drop ordering, extra templates, analytics chart or file-upload field.
- Confirmation email depends on the configured SMTP sandbox. The app continues if email fails.
- No password reset, email verification or organization profile editing yet.
- Cloudinary upload failures block image saves; the UI tells the organizer to retry or save without images.

## Project documents

- [Phase 0 setup and file inventory](docs/phase-00-setup.md)
- [Participant registration and transaction notes](docs/phase-05b-registration.md)
- [Event management, participants and theme controls](docs/phase-06-event-management.md)
- [Original assignment](docs/source/hiring-assignment.txt)
- [Original setup brief](docs/source/mern-setup-brief.txt)
