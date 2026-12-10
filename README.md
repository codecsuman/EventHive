<div align="center">

# 🐝 EventHive

**Create events. Build no-code landing pages. Collect registrations. Manage everything in one dashboard.**

[![Live Demo](https://img.shields.io/badge/Live-Demo-success?style=for-the-badge&logo=vercel)](https://event-hive-km4a.vercel.app)
![React](https://img.shields.io/badge/React_18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Node](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

**[🌐 Live App](https://event-hive-km4a.vercel.app)** · **[🎯 Demo Event](https://event-hive-km4a.vercel.app/event/demo-techfest-2027)** · **[🐛 Report Bug](../../issues)**

</div>

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Live Demo & Test Credentials](#-live-demo--test-credentials)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Status](#-project-status)
- [Run Locally](#-run-locally)
- [Environment Variables](#-environment-variables)
- [Testing](#-testing)
- [Database Design](#-database-design)
- [API Overview](#-api-overview)
- [Assumptions & Rules](#-assumptions--rules)
- [Known Limitations](#-known-limitations)
- [Troubleshooting](#-troubleshooting)
- [Deliverables](#-deliverables)
- [Project Documents](#-project-documents)

---

## 🎯 Overview

EventHive is a full-stack event management and registration platform for organizations. An organization can:

- Create an event and build its public landing page **without code**
- Choose exactly what the registration form collects
- Define ticket categories and capacity
- Publish a readable public link
- Manage every participant from one dashboard

All registrations are **free**, so there is no payment gateway.

> Built as the take-home assignment for **Addon Shareware Private Limited** (fresher hiring).

---

## 🚀 Live Demo & Test Credentials

| | |
| --- | --- |
| **Frontend (Vercel)** | https://event-hive-km4a.vercel.app |
| **Public demo event** | https://event-hive-km4a.vercel.app/event/demo-techfest-2027 |

**Demo organization account** (created by `npm run seed`):

| Email | Password |
| --- | --- |
| `demo@eventhive.test` | `Demo1234` |

> There is no platform admin account because the admin panel is a bonus module that was not built.

---

## ✨ Features

### Organization side

- 🔐 **Auth**: sign-up with logo, login, logout, JWT sessions, bcrypt password hashing
- 🛡️ **Access control**: every query is scoped to the logged-in organization on the server
- 📊 **Dashboard**: total/active events, total registrations, upcoming and past events, recent registrations, create-event shortcut
- 📅 **Event CRUD**: details, date and time, online/offline mode, venue or meeting link, organizer and contact info, banner and logo uploads

### 🎨 No-code landing page builder

- Hero heading, subheading, highlights and button text
- 7 section types: **About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact**
- Add, remove and reorder sections (accessible up/down buttons)
- **Live preview** before publishing
- Theme controls: colour, font, light/dark mode, button style

### 📝 Dynamic registration form builder

- **9 field types**: short text, long text, email, phone, number, dropdown, radio, checkbox, date
- Required/optional flags and custom options
- Reordering and server-side validation
- Renders automatically on the public event page

### 🎟️ Tickets & capacity

- Multiple ticket categories with per-category seats
- Event-wide registration limit and registration window
- Remaining seats shown publicly
- Automatic closure on sell-out or end date

### 🌍 Publishing & public registration

- Unique readable slug (e.g. `/event/demo-techfest-2027`)
- Publish, unpublish, close and reopen registrations
- Public page needs **no login**
- Transaction-safe seat allocation, unique registration ID, duplicate prevention
- Confirmation page and confirmation email
- Rate limiting on registration

### 👥 Event management dashboard

- Totals, per-category counts and seats remaining
- Participant list with full expandable details
- Search by name, email or phone
- Filter by ticket category and date, with pagination
- **CSV export**
- Edit, publish, close and delete actions

### 💎 UI / UX

Responsive layouts, loading skeletons, empty states, field-level errors, accessible labels and mobile-friendly navigation.

---

## 🧰 Tech Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Client | React 18 + Vite | Component-based UI, fast dev server, small production build |
| Styling | Tailwind CSS | Responsive utility classes without a separate CSS system |
| Routing | React Router | Protected organization routes and public event routes |
| HTTP | Axios | One API client with auth and forced-logout interceptors |
| Server | Node.js + Express | Small, readable REST API with familiar middleware |
| Database | MongoDB + Mongoose | Events embed ordered sections, form fields and ticket categories, so each page is one document and reordering is simple |
| Auth | JWT + bcrypt | Stateless API sessions and hashed passwords |
| Uploads | Cloudinary + multer | Hosted banner and logo images |
| Email | Nodemailer + SMTP sandbox | Confirmation emails without a production mail provider |
| Validation | Zod | One schema per request validates and normalizes input |
| Tests | Node test runner + mongodb-memory-server | API integration tests without touching a real database |

---

## ✅ Project Status

**Complete.** Core modules 1–9 and the UI/UX requirements are implemented end to end. The production client build succeeds and the server test suite passes (**9/9**).

| Module | Status |
| --- | --- |
| 1. Organization registration & authentication | ✅ Complete |
| 2. Organization dashboard | ✅ Complete |
| 3. Event creation | ✅ Complete |
| 4. Landing page builder | ✅ Complete |
| 5. Dynamic registration form builder | ✅ Complete |
| 6. Ticket categories & capacity | ✅ Complete |
| 7. Publishing & public link | ✅ Complete |
| 8. Participant registration | ✅ Complete |
| 9. Event management dashboard | ✅ Complete |
| 10. Admin panel (bonus) | ⏭️ Skipped |
| 11. UI/UX | ✅ Complete |

**Intentionally skipped bonus items:** platform admin panel, QR-code tickets, drag-and-drop ordering (up/down buttons used instead), extra landing-page templates, registrations-over-time charts, file-upload fields.

---

## 💻 Run Locally

**Requirements:** Node.js 22 or 24, npm, Git, MongoDB (or Atlas).

### 1. Clone

```bash
git clone https://github.com/codecsuman/eventhive.git
cd eventhive
```

### 2. Start MongoDB

Registration uses a MongoDB **transaction**, so use Atlas or a local single-node replica set. For a fresh local database (PowerShell):

```powershell
New-Item -Type Directory -Force "$env:LOCALAPPDATA/EventHive/db"
mongod --replSet rs0 --bind_ip 127.0.0.1 --port 27018 --dbpath "$env:LOCALAPPDATA/EventHive/db"
```

Leave that terminal running, then initialize the set once from another terminal:

```powershell
mongosh "mongodb://127.0.0.1:27018" --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27018'}]})"
```

Set `MONGO_URI` in `server/.env.local`:

```text
mongodb://127.0.0.1:27018/eventhive_local?replicaSet=rs0
```

> A standalone MongoDB on port 27017 works for browsing and editing, but new registrations need a replica set.

### 3. Create environment files

```powershell
foreach ($mode in 'local', 'demo', 'production') {
  foreach ($app in 'server', 'client') {
    if (!(Test-Path "$app/.env.$mode")) {
      Copy-Item "$app/.env.example" "$app/.env.$mode"
    }
  }
}
```

Then fill in real values (see [Environment Variables](#-environment-variables)).

### 4. Install and run

**Terminal 1: server**

```bash
cd server
npm ci
npm run dev
```

**Terminal 2: client**

```bash
cd client
npm ci
npm run dev
```

Open **http://localhost:5173**. API health check: **http://localhost:5000/api/health**

### 5. Load demo data

```bash
cd server
npm run seed
```

Creates one demo organization, a published event with all seven landing sections, three ticket categories, extra form fields and three sample participants. The demo event is served at `/event/demo-techfest-2027`.

### 6. Verify the production build

```bash
cd client
npm run build
```

The static bundle is written to `client/dist`.

---

## 🔑 Environment Variables

**Server** (`server/.env.*`): `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `CORS_ORIGINS`, `TRUST_PROXY`, `CLOUDINARY_*`, `SMTP_*`

**Client** (`client/.env.*`): `VITE_API_URL`, `VITE_DEV_PORT`

| Variable | Notes |
| --- | --- |
| `VITE_API_URL` | Single place the frontend reads the API address. Locally `http://localhost:5000/api`; in production, the public API origin plus `/api`. **Baked in at build time**, so set it before `npm run build`. |
| `CLIENT_URL` | Canonical frontend origin used for public event links. |
| `CORS_ORIGINS` | Comma-separated list of every allowed browser origin. Must include the production frontend URL and `http://localhost:5173`. |
| `TRUST_PROXY` | `true` (or hop count) behind a hosting reverse proxy, `false` for direct local access. |

`APP_ENV` selects the env file; npm scripts set it for you:

| Command | `APP_ENV` | File loaded |
| --- | --- | --- |
| `npm run dev` | `local` | `server/.env.local` |
| `npm run demo` | `demo` | `server/.env.demo` |
| `npm run start` | `production` | `server/.env.production` |
| `npm run seed` | `local` | `server/.env.local` |

- Variables already set in the shell or hosting platform take precedence over the file.
- On a hosting platform the `.env.*` files are optional.
- The server validates env values **before** connecting to MongoDB and will not listen if the connection fails.
- 🚫 Never commit a real `.env` file. Only the two `.env.example` files belong in Git.

---

## 🧪 Testing

```bash
cd server
npm test
```

Runs **9 tests, 0 failures**, covering authentication, dynamic form validation, registration transactions and concurrency, visibility and capacity rules, participant search/filter/pagination, CSV export, theme persistence and cross-organization access denial.

Tests use isolated MongoDB instances via `mongodb-memory-server-core` (the registration test uses a replica set). On Windows, the first run downloads a MongoDB binary. To reuse an installed one:

```powershell
$env:MONGOMS_SYSTEM_BINARY = 'C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe'
npm test
```

---

## 🗄️ Database Design

Three collections; event-owned configuration is embedded in the Event document.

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

**Why embed ticket categories, form fields and sections?**

- One event document fetches everything the builder and public page need.
- Ordered arrays make reordering simple.
- Registrations stay small and reference the event; a **field snapshot** preserves the labels and types the participant actually saw.
- Event queries always filter by `org: req.org._id`, so another organization cannot read or edit them even with a guessed id.

**Key indexes**

- `Organization.email`: unique
- `Event.slug`: unique, sparse
- `Registration.registrationId`: unique
- `Registration`: unique per-event email, plus organization/event/date indexes for dashboard queries

---

## 🔌 API Overview

All organization endpoints require `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an organization |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Current organization |
| GET/POST | `/api/events` | List or create events |
| GET/PUT/DELETE | `/api/events/:id` | Read, update or delete an event |
| GET/PUT | `/api/events/:id/tickets` | Ticket categories, capacity, registration window |
| GET/PUT | `/api/events/:id/form` | Dynamic form fields |
| GET/PUT | `/api/events/:id/page` | Hero, sections and theme |
| POST | `/api/events/:id/publish` | Publish and create the slug |
| POST | `/api/events/:id/unpublish` | Return to draft |
| POST | `/api/events/:id/close` | Close registrations, keep the page |
| POST | `/api/events/:id/reopen` | Reopen registrations |
| GET | `/api/events/:id/stats` | Totals, category counts, seats remaining |
| GET | `/api/events/:id/participants` | Search, filter and paginate participants |
| GET | `/api/events/:id/participants/export` | Download filtered participants as CSV |
| GET | `/api/public/events/:slug` | Public event page data |
| POST | `/api/public/events/:slug/register` | Register a participant |

---

## 📌 Assumptions & Rules

- One organization account owns its events; there is no team or member model.
- Every event keeps the default **Full Name** and **Email** fields required. Email is the duplicate-detection and confirmation key.
- One email can register once per event (case-insensitive).
- Event dates and registration windows are date-only values interpreted in UTC. Times are stored as `HH:mm` strings.
- A draft or unpublished event returns not found publicly. A closed event still shows its page but disables registration.
- Each section type appears at most once, with at most 7 sections and 30 schedule/speaker/sponsor items or 20 FAQs.
- A ticket category with sold tickets cannot be deleted; set it inactive instead.
- Event-wide and per-category capacity are both enforced; the lower remaining number wins.
- Registrations are committed **before** email delivery. A delivery failure keeps the registration and marks `emailStatus` as failed.
- Section text is stripped of HTML on the server and rendered as text, never with `dangerouslySetInnerHTML`.
- Speaker photos and sponsor logos are URL fields. Only event banners and logos use the upload pipeline.

---

## ⚠️ Known Limitations

- Local registration requires a replica set or Atlas.
- No admin panel, QR ticket, drag-and-drop ordering, extra templates, analytics chart or file-upload field.
- Confirmation email depends on the configured SMTP sandbox; the app continues if email fails.
- No password reset, email verification or organization profile editing yet.
- Cloudinary upload failures block image saves; the UI tells the organizer to retry or save without images.

---

## 🛠️ Troubleshooting

The server connects to MongoDB before it listens. On failure it prints a sanitized reason (credentials masked), exits non-zero and never opens the port. Check live status with `GET /api/health` (`200` + `"database":"connected"` or `503` + `"database":"disconnected"`).

<details>
<summary><b><code>querySrv ECONNREFUSED</code> / <code>ESERVFAIL</code> with an Atlas <code>mongodb+srv://</code> URI</b></summary>

Node may inherit a loopback DNS server (e.g. from a VPN/proxy adapter) that refuses SRV queries. The server retries the lookup with `DNS_SERVERS` (default `1.1.1.1,8.8.8.8`) for that process only. Override if needed:

```text
DNS_SERVERS=1.1.1.1,8.8.8.8
```
</details>

<details>
<summary><b><code>MongooseServerSelectionError</code>, <code>tlsv1 alert internal error</code> or IP/whitelist message</b></summary>

Almost always Atlas configuration, not code:

1. Open [MongoDB Atlas](https://cloud.mongodb.com) and select the project.
2. **Security → Network Access**: add the public IP of the machine running the server (`0.0.0.0/0` for a quick test, narrow it afterwards).
3. Confirm the cluster is running (not paused) and the database user matches `MONGO_URI`.
4. Wait a minute, then run `npm run start` again.

Check your public IP: `(Invoke-RestMethod https://api.ipify.org?format=json).ip`
</details>

<details>
<summary><b><code>ECONNREFUSED</code> for a local <code>mongodb://</code> URI</b></summary>

Start the local MongoDB service (`Get-Service MongoDB`) or correct the host and port in `MONGO_URI`. Registration needs a replica set or Atlas.
</details>

<details>
<summary><b>Timeouts on slow networks</b></summary>

Both default to 10 seconds. Raise them in the env file:

```text
MONGO_SERVER_SELECTION_TIMEOUT_MS=20000
MONGO_CONNECT_TIMEOUT_MS=20000
```
</details>

---

## 📦 Deliverables

| Deliverable | Status |
| --- | --- |
| GitHub repository | ✅ Source committed with step-by-step history |
| README | ✅ Overview, stack rationale, setup, schema, credentials, features, assumptions, limitations |
| `.env.example` files | ✅ In `server/` and `client/`; real `.env.*` files are git-ignored |
| Test credentials | ✅ `demo@eventhive.test` / `Demo1234` (via `npm run seed`) |
| Live deployment | ✅ Frontend: https://event-hive-km4a.vercel.app |
| Demo video | ⬜ _Add your Loom / unlisted YouTube link here_ |

---

## 📚 Project Documents

- [Phase 0 setup and file inventory](docs/phase-00-setup.md)
- [Participant registration and transaction notes](docs/phase-05b-registration.md)
- [Event management, participants and theme controls](docs/phase-06-event-management.md)
- [Original assignment](docs/source/hiring-assignment.txt)
- [Original setup brief](docs/source/mern-setup-brief.txt)

---

<div align="center">

Built by **[Suman](https://github.com/codecsuman)** · B.Tech IT, RCC Institute of Information Technology

</div>
