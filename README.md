# EventHive

EventHive is an event management and registration platform for organizations. Phase 2 adds organization authentication, event creation and editing, optional image uploads and an organization dashboard backed by a local MongoDB instance.

## Run locally

Use Node.js 22 or 24, npm, Git and a running MongoDB instance. This workspace already has its local environment files. For a fresh clone, follow the environment setup in the [Phase 0 guide](docs/phase-00-setup.md).

Open two terminals at the repository root. In the first, start the API.

```powershell
cd server
npm ci
npm run dev
```

In the second, start the client.

```powershell
cd client
npm ci
npm run dev
```

Open [the home page](http://localhost:5173). The connection card should show API status **ok** and environment **local**. To inspect the same response directly, open [the health endpoint](http://localhost:5000/api/health).

## Stack and data design

React renders the user interface. Vite runs the development server and builds the client. Tailwind supplies the layout and styles. Express handles HTTP requests in Node.js. Mongoose connects the API to MongoDB.

MongoDB fits the planned landing page and form builders because each event can have its own ordered sections, field definitions and ticket categories. The project uses three collections.

| Collection | Relationship |
| --- | --- |
| Organization | Owns many events and authenticates with a hashed password. |
| Event | References its organization. Ticket categories and form fields will be embedded in a later phase. |
| Registration | References one event and will store the selected ticket category and the participant’s answers. |

## Scope and assumptions

Phase 1 covers organization registration, login, logout, JWT protection, bcrypt password hashing and an optional Cloudinary logo. Phase 2 covers event create, list, edit and delete with organization-scoped ownership checks, optional banner and logo uploads, and dashboard counts. Later phases will add ticket categories, dynamic registration forms, public landing pages and registration.

An **active event** means its status is `published` and its date is today or later. Every event query is filtered by `org: req.org._id`, so one organization can never read or change another organization’s events.

All three environments initially target this computer so the modes can be tested locally. Each server mode has its own database name and JWT secret. Deployment URLs and provider credentials belong in the corresponding private environment files.

## Project documents

- [Phase 0 setup, checks and file inventory](docs/phase-00-setup.md)
- [Original assignment](docs/source/hiring-assignment.txt)
- [Original setup brief](docs/source/mern-setup-brief.txt)
