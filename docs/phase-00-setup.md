# Phase 0 · Connect the client, API and database

The first working path is short. The home page asks Express for `GET /api/health`. Express starts listening after Mongoose connects to the selected database. A successful response contains the API status and the environment the server actually loaded.

## 1. Prepare the machine

Install Node.js with npm, Git, and MongoDB Community Server or use an Atlas connection string. The commands below use PowerShell from the EventHive repository root. On Windows, if PowerShell blocks the npm script wrapper, type `npm.cmd` wherever a command uses `npm`.

## 2. Set up the environment files

The original workspace already contains the six private files. On a fresh clone, run this once to create the missing copies.

```powershell
foreach ($mode in 'local', 'demo', 'production') {
  foreach ($app in 'server', 'client') {
    if (!(Test-Path "$app/.env.$mode")) {
      Copy-Item "$app/.env.example" "$app/.env.$mode"
    }
  }
}
```

Set the database at the end of each server file’s `MONGO_URI` according to this table. Local MongoDB defaults to `mongodb://127.0.0.1:27017/` followed by the database name.

| Mode | Database | Server command | Client command |
| --- | --- | --- | --- |
| local | eventhive_local | `npm run dev` | `npm run dev` |
| demo | eventhive_demo | `npm run demo` | `npm run build:demo` |
| production | eventhive_prod | `npm run start` | `npm run build` |

The server scripts set `APP_ENV` using `cross-env`. Running `node index.js` with no selector also loads local. After configuring the private production file, copy its settings into `server/.env.local`, then set `PORT=5000` and `MONGO_URI=mongodb://127.0.0.1:27017/eventhive_local` there. Set `VITE_API_URL=http://localhost:5000/api` in `client/.env.local`. Each mode reads its own file at startup, and all local modes use port 5000 in this workspace.

Demo and production require the full list below. This workspace uses Atlas for the production database and Mailtrap Email Sandbox on port 2525 for production-mode email testing. Sandbox messages go to the Mailtrap inbox. When deploying to separate origins, set the public frontend origin in `CLIENT_URL` and the backend address including `/api` in the client’s `VITE_API_URL`, then rebuild the client.

| Server settings | What to put there |
| --- | --- |
| PORT | API port, 5000 for every mode in this workspace. |
| MONGO_URI | Connection string including the database name for this mode. |
| JWT_SECRET, JWT_EXPIRES_IN | The JWT signing secret and token lifetime. Local and production use the same configured values in this workspace. |
| CLIENT_URL | Exact browser origin permitted by CORS, initially `http://localhost:5173`. |
| CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET | Cloudinary settings. The supplied example values are sufficient for the health check. |
| SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM | SMTP server, port, login and sender. Mailtrap sandbox credentials can be filled in for the email phase. |

The client uses one public setting, `VITE_API_URL`. Vite reads `.env.local` during development. The demo and production builds use the value in their respective mode files. Set those URLs before building for a hosted API. Everything prefixed with `VITE_` can be read by the browser.

## 3. Start the server

Start MongoDB, then in the first terminal run the commands below.

```powershell
cd server
npm ci
npm run dev
```

Open [the health endpoint](http://localhost:5000/api/health). Expect the following JSON.

```json
{"status":"ok","env":"local","database":"connected"}
```

This check opens a database connection during startup. It creates no documents or collections.

## 4. Open the client

In a second terminal from the repository root, run the following commands.

```powershell
cd client
npm ci
npm run dev
```

Open [the home page](http://localhost:5173). It displays a loading message while the request is pending, then **API status → ok** and **Environment → local**. To exercise recovery, stop the server with Ctrl+C, refresh the page, restart the server, and select **Try again**.

## 5. Check the other modes and Git

From `server/`, start demo or production using the command in the mode table, then open `/api/health` on that mode’s configured port. From `client/`, run each build command. Each produces a static site in `client/dist/`.

From the repository root, verify the six private files are ignored and the two example files are tracked.

```powershell
git check-ignore -- server/.env.local server/.env.demo server/.env.production client/.env.local client/.env.demo client/.env.production
git ls-files -- server/.env.example client/.env.example
git status --short
```

## 6. Locate each file

Paths in each row share the purpose shown beside them.

| File | Purpose |
| --- | --- |
| `.gitignore` | Excludes private settings, installed packages, build output and logs. |
| `README.md` | Introduces the project, stack, planned collections and local startup. |
| `docs/source/hiring-assignment.txt` | Preserves the supplied assignment text. |
| `docs/source/mern-setup-brief.txt` | Preserves the supplied setup instructions. |
| `docs/phase-00-setup.md` | This phase’s walkthrough and file inventory. |
| `server/package.json`, `client/package.json` | Declare each app’s name, dependencies and commands. |
| `server/package-lock.json`, `client/package-lock.json` | Pin the exact packages installed by `npm ci`. |
| `server/.env.example`, `client/.env.example` | Provide safe templates for a fresh clone. |
| `server/.env.local`, `server/.env.demo`, `server/.env.production` | Hold private settings for each server mode. |
| `client/.env.local`, `client/.env.demo`, `client/.env.production` | Select the public API address for each client mode. |
| `server/config/env.js` | Reads the selected file, checks required values and converts port numbers. |
| `server/config/db.js` | Connects Mongoose and reports a database startup failure. |
| `server/index.js` | Configures CORS, JSON parsing, routes and error handling, then starts the API. |
| `server/routes/health.js` | Returns the API status and selected environment. |
| `server/middleware/errorHandler.js` | Turns request errors into JSON responses. |
| `server/controllers/.gitkeep`, `server/models/.gitkeep`, `server/utils/.gitkeep` | Keep the requested empty backend directories in Git until their first modules are added. |
| `client/index.html` | Provides the document and mount point for React. |
| `client/vite.config.js` | Enables the React plugin and keeps the dev client on port 5173. |
| `client/tailwind.config.js` | Tells Tailwind where to look for classes. |
| `client/postcss.config.js` | Runs Tailwind and Autoprefixer during CSS processing. |
| `client/src/main.jsx` | Loads global styles and mounts the application. |
| `client/src/App.jsx` | Renders the home page. |
| `client/src/index.css` | Loads Tailwind’s CSS layers and sets the base typography and colors. |
| `client/src/api/axios.js` | Configures the API address and request timeout. |
| `client/src/pages/Home.jsx` | Requests the health response and handles loading, success and retry. |
| `client/src/components/.gitkeep`, `client/src/context/.gitkeep` | Keep the shared component and context directories in Git. |

## Verification on 8 December 2026

- With Node.js 24 and the local MongoDB service, the API returned the expected health JSON. Headless Chrome loaded the React home page and displayed **ok** and **local**.
- Demo and production configurations connected to their respective databases and returned the matching environment. These checks used temporary test ports so the local API could keep running on port 5000.
- Both client builds completed. The API returned the CORS header for the configured client origin, a 404 for an unknown route and a 400 for malformed JSON.
- Git’s ignore check matched all six private environment files. The two example files are included in the setup commit.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| MongoDB connection failed | Start the MongoDB service or check the Atlas URI, credentials and network access. |
| Browser shows a connection error | Open the health URL directly. If it responds, compare the browser’s origin with `CLIENT_URL` and the API address with `VITE_API_URL`. Restart after editing the files. |
| A port is already in use | Stop the process using the port or update the port and its matching URL. |
| An environment key is missing | Copy the named key from the example into the selected file and supply its value. |
