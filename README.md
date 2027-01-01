# HireTrack Frontend

The web client for **HireTrack**, a job application tracker. It lets users record every application, move each one through its hiring stages, keep notes, and see a clear picture of their pipeline and the follow-ups that need attention.

The app is a single-page React application styled with Tailwind CSS. It talks to the HireTrack FastAPI backend through a same-origin `/api/v1` proxy, so the backend's address is never exposed in the client code.

---

## Features

- **Secure accounts.** Sign in or create an account from one form. Values you have typed carry over when you switch tabs.
- **Dashboard.** Total applications, response rate, in-pipeline count, applications needing follow-up, a status breakdown, and recent activity.
- **Application management.** Add, edit, and delete applications. Search by company or role, filter by status, sort, and paginate.
- **Status workflow.** Change an application's status from the list or the details panel. Each change is recorded in a status history.
- **Details panel.** Notes, source, applied date, and the full status timeline for each application.
- **Responsive design.** Layouts for phones, tablets, and desktops, with no horizontal scrolling at any width.
- **Session handling.** Sessions are restored on page load. Expired sessions return the user to sign-in.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| UI library | React 19 |
| Build tool | Vite 7 |
| Styling | Tailwind CSS 4 |
| Icons | lucide-react |
| Hosting | Netlify |

---

## Project structure

```
frontend-react/
├── public/
│   └── _redirects            # API proxy and SPA fallback (drag-and-drop deploys)
├── src/
│   ├── main.jsx              # Entry point
│   ├── App.jsx               # Shows sign-in or the app shell
│   ├── index.css             # Tailwind entry point
│   ├── components/
│   │   ├── AppShell.jsx      # Sidebar (desktop) and menu drawer (mobile)
│   │   ├── ApplicationDrawer.jsx  # Details panel with status history
│   │   ├── ApplicationForm.jsx    # Create and edit form
│   │   └── ui.jsx            # Buttons, fields, modal, badges, empty states
│   ├── context/
│   │   ├── AuthContext.jsx   # Sign in, sign up, session restore
│   │   └── ToastContext.jsx  # Notifications
│   ├── lib/
│   │   ├── api.js            # All backend calls, under /api/v1
│   │   └── format.js         # Status metadata, date formatting
│   └── pages/
│       ├── AuthPage.jsx
│       ├── DashboardPage.jsx
│       └── ApplicationsPage.jsx
├── index.html
├── netlify.toml              # Build settings and API proxy rule
├── vite.config.js            # Local development server and proxy
├── package.json
└── CONNECT.md                # Backend connection and deployment guide
```

---

## Getting started

### Prerequisites

- Node.js 20 or later
- npm
- A running HireTrack backend (local or deployed)

### Installation

```bash
git clone <your-repository-url>
cd frontend-react
npm install
```

### Run locally

The dev server forwards `/api` requests to a backend. By default that is `http://127.0.0.1:8000`.

```bash
# Option 1: local backend
uvicorn app.main:app --reload        # in the backend folder
npm run dev                          # in this folder

# Option 2: deployed backend
VITE_API_TARGET=https://<your-backend-url> npm run dev
```

Open `http://localhost:5173`.

### Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server with hot reload |
| `npm run build` | Create an optimized production build in `dist/` |
| `npm run preview` | Serve the production build locally |

---

## Configuration

The browser never needs the backend's address. All requests go to `/api/v1` on the same origin, and a proxy rule forwards them to the backend.

| Where | Purpose |
| --- | --- |
| `netlify.toml` | Production proxy: `/api/*` to the backend URL |
| `public/_redirects` | Same proxy rule, used by drag-and-drop deploys |
| `VITE_API_TARGET` (environment variable) | Development only: the backend that `npm run dev` forwards to |

To change the backend address in production, update the URL in both `netlify.toml` and `public/_redirects`, then redeploy.

---

## Deployment

### Netlify (recommended)

1. Connect the repository to Netlify.
2. Use these build settings (they are also defined in `netlify.toml`):

   | Setting | Value |
   | --- | --- |
   | Base directory | `frontend-react` (leave empty if this is its own repository) |
   | Build command | `npm run build` |
   | Publish directory | `dist` |

3. Deploy.

Git-based deploys read `netlify.toml`, so the API proxy is active automatically. For manual deploys, upload the `dist/` folder and make sure `_redirects` is included.

See [`CONNECT.md`](./CONNECT.md) for the full step-by-step guide.

---

## Responsive behavior

| Screen | Navigation | Applications view | Dashboard stats |
| --- | --- | --- | --- |
| Phone (< 768px) | Top bar with menu drawer | Card list | 1 column |
| Tablet (768px – 1023px) | Top bar with menu drawer | Table | 2 columns |
| Desktop (1024px and up) | Fixed sidebar | Full table | 4 columns (1280px and up) |

Sign-in uses a two-panel layout on desktop and a single centered card on smaller screens.

---

## Troubleshooting

| Message or symptom | Likely cause | Fix |
| --- | --- | --- |
| "Can't reach the server right now" | Backend is starting up (free hosting sleeps after inactivity) or is down | Wait about a minute and retry. Check the backend's `/health` endpoint. |
| Requests return 404 on `/api/...` | Proxy rule not active | Check `netlify.toml` and confirm the deploy used the correct base directory. |
| "Invalid email or password" | Wrong credentials or no account yet | Use **Create account** first. |
| Redirected to sign-in unexpectedly | Session token expired | Sign in again. |

For more detail, see [`CONNECT.md`](./CONNECT.md).

---

## Security

- Passwords are sent only to the backend, over HTTPS, and are never stored in the browser.
- The session token is stored in `localStorage` under `ht_token`.
- No secrets, database URLs, or backend keys belong in this repository. `.env` files are ignored by `.gitignore`.
- The app does not display any sample or demo data. Every record comes from the authenticated backend.

To report a security issue, contact the maintainer privately rather than opening a public issue.

---

## License

Add your license here, for example `MIT`.
