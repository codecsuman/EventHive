# Phase 5B · Participant registration

Open a published event, choose a ticket and complete the organizer’s form. A successful booking opens a private confirmation screen with a copyable ID. The receipt survives refresh in the same history entry for 30 minutes. No public lookup exposes participant details.

## API and manual check

In Postman, GET `/api/public/events/:slug` and copy an available ticket ID. POST to `/api/public/events/:slug/register` with JSON like this, including any additional required fields configured on that event.

```json
{"ticketCategoryId":"<ID from the event>","answers":{"full_name":"Alex River","email":"alex@example.com","phone":"9876543210"}}
```

A 201 receipt includes `registrationId`, `fullName`, `eventName`, `ticketCategoryName`, `schedule`, `location`, `contact`, `slug`, `url` and `emailStatus`. A validation error returns 400 and can include a field-keyed `errors` object. Draft or missing events return 404. Duplicates, closed windows and unavailable seats return 409. The submission limit is 20 requests per minute per IP.

One normalized email can register once per event. The event’s date-only registration window uses UTC. With no organizer timezone field, event clock times are interpreted as UTC. The SMTP settings are `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `EMAIL_FROM`. The public event link uses `CLIENT_URL`.

## Data consistency

Use Atlas or a MongoDB replica set. Each booking reads current registrations and the event inside a transaction. The conditional update requires a published event, event-wide capacity and an active ticket with stock. All bookings update the same event, so a competing booking retries on a fresh snapshot. A failed insert rolls back the sale. An event version check prevents stale organizer edits from restoring a sold seat. The email index enforces the duplicate rule and a registration ID collision retries with a new cryptographic ID.

Email runs after commit. A delivery failure keeps the booking and marks its email status failed. An interrupted process between commit and delivery may leave a pending email.

## Local replica set

For a fresh local database, create a separate data directory and run a second MongoDB instance on an unused port. The example uses 27018. Do this once in PowerShell with MongoDB binaries on PATH.

```powershell
New-Item -Type Directory -Force "$env:LOCALAPPDATA/EventHive/db"
mongod --replSet rs0 --bind_ip 127.0.0.1 --port 27018 --dbpath "$env:LOCALAPPDATA/EventHive/db"
```

Leave it running. In another terminal initialize the new instance.

```powershell
mongosh "mongodb://127.0.0.1:27018" --eval "rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27018'}]})"
```

Set the private local `MONGO_URI` to `mongodb://127.0.0.1:27018/eventhive_local?replicaSet=rs0` and restart the API. This starts a fresh database. Existing standalone data stays in its original directory.

## Implementation and checks

| Files | Responsibility |
| --- | --- |
| `server/models/{Event,Registration}.js` | Version-checked event updates and indexed registrations with historical field snapshots. |
| `server/validators/registration.js`, `server/controllers/eventSettingsController.js` | Validate answers for all nine field types and reject reserved field keys. |
| `server/controllers/registrationController.js`, `server/routes/publicRoutes.js` | Rate-limited public endpoint, booking transaction, receipt and post-commit delivery. |
| `server/services/emailService.js`, `server/templates/registrationConfirmation.js` | SMTP transport and escaped plain-text/HTML emails. |
| `server/controllers/dashboardController.js`, `server/middleware/errorHandler.js` | Current and legacy category names, edit conflicts and field errors. |
| `client/src/components/public/PublicRegistration.jsx`, `client/src/pages/PublicEvent.jsx` | Ticket selection, validation, submission and capacity refresh. |
| `client/src/pages/RegistrationConfirmation.jsx`, `client/src/App.jsx` | Receipt page and route. |
| `server/test/registration.test.js`, server package and lock files | Test runner, isolated replica set, mail transport and dependencies. |

From `server/`, run `npm test`. The test helper starts an isolated replica set. To use an installed MongoDB binary, set `MONGOMS_SYSTEM_BINARY` to its absolute path first. Four initial test groups passed, covering dynamic validation, duplicate prevention, mail success/failure via an in-memory transport, visibility/windows, capacity, stale edits and dashboard totals. Five simultaneous requests for one seat produced one 201 and four 409 responses.
