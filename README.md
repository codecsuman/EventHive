# EventHive

EventHive is an event management and registration platform for organizations. Phases 1–3 add organization authentication, event management, ticket categories, capacity limits and a dynamic registration form builder. Phase 4A adds a landing page builder with ordered sections and a live preview, backed by a local MongoDB instance.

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

Open [the home page](http://localhost:5173). To check that the local API is running, open [the health endpoint](http://localhost:5001/api/health).

## Stack and data design

React renders the user interface. Vite runs the development server and builds the client. Tailwind supplies the layout and styles. Express handles HTTP requests in Node.js. Mongoose connects the API to MongoDB.

MongoDB fits the landing page and form builders because each event can have its own ordered sections, field definitions and ticket categories. The project uses three collections.

| Collection | Relationship |
| --- | --- |
| Organization | Owns many events and authenticates with a hashed password. |
| Event | References its organization and embeds its registration settings, ticket categories, ordered form fields, hero content and ordered landing-page sections. |
| Registration | References one event and stores the selected ticket category and the participant’s answers. |

## Scope and assumptions

Phase 1 covers organization registration, login, logout, JWT protection, bcrypt password hashing and an optional Cloudinary logo. Phase 2 covers event create, list, edit and delete with organization-scoped ownership checks, optional banner and logo uploads, and dashboard counts. Phase 3 adds ticket categories, per-category seat counts, registration windows, an event-wide registration limit and a dynamic registration form builder. Phase 4A adds hero content, ordered landing-page sections, section editors and a live preview. Later phases will add theme customisation, section image uploads, publishing and attendee registration.

An **active event** means its status is `published` and its date is today or later. Every event query is filtered by `org: req.org._id`, so one organization can never read or change another organization’s events, tickets or form.

Ticket and form data are embedded inside the Event document. This keeps the event, its capacity and its form in one query and makes reordering fields simple.

- A category’s `sold` count is server-only. Clients can never set or increase it.
- A category that already has sold tickets cannot be deleted. Set it inactive instead.
- The default **Full Name** and **Email** fields cannot be deleted and must stay required. Email is needed for confirmation emails.
- The `key` and `type` of an existing field cannot change after the event has registrations, so old answers stay valid.
- Dropdown, radio and checkbox fields need 2 to 20 unique options. Other field types cannot have options.
- An event always has at least one ticket category. New events start with General (100 seats) and three default form fields.

The landing page is also stored with the event. `pageContent` holds the hero heading, subheading, highlights and button text. `sections[]` holds the ordered page blocks. New events automatically start with **About**, **Venue** and **Contact** sections. A future public page will use the same `LandingPage` renderer that powers the builder preview, so what the organization previews is exactly what visitors will see.

- Each section type can be used only once per event. This keeps the builder simple and avoids duplicate anchors and competing content.
- A page has at most 7 sections: About, Schedule, Speakers, Sponsors, Venue, FAQs and Contact.
- Schedule and speaker/sponsor lists hold at most 30 items; FAQs hold at most 20 questions.
- Section text is plain text. The server strips HTML tags before saving and the renderer never uses `dangerouslySetInnerHTML`, which prevents XSS.
- Map and sponsor links must start with `http://` or `https://`; schemes such as `javascript:` are rejected.
- Section order is reassigned from the array position on the server. Each type has its own content shape and its own small editor.
- Speaker photos and sponsor logos are represented in the data model but their upload controls arrive in Phase 4B.

The protected landing-page endpoints are `GET /api/events/:id/page` and `PUT /api/events/:id/page`. Both are organization-scoped, and a wrong or foreign event id returns `404`.

The local API uses port 5001 and the local MongoDB database. Its private environment file copies the other settings from production, including JWT, Cloudinary and Mailtrap. Production uses port 5000 and Atlas. Set the live frontend origin in `server/.env.production` and the live API URL in `client/.env.production` before building the deployed client.

## Project documents

- [Phase 0 setup, checks and file inventory](docs/phase-00-setup.md)
- [Original assignment](docs/source/hiring-assignment.txt)
- [Original setup brief](docs/source/mern-setup-brief.txt)
