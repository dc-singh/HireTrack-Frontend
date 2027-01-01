# HireTrack: Connect the React Frontend to the Render Backend

This guide connects the React frontend (`frontend-react/`) to your FastAPI backend on Render,
and deploys the frontend to Netlify.

---

## 1. How the pieces connect

```
Browser  ──►  https://<your-site>.netlify.app/api/v1/...   (the only address the browser knows)
                       │
                       │  netlify.toml proxy rule (server side, invisible to visitors)
                       ▼
              https://hiretrack-api-hy6y.onrender.com/api/v1/...
                       │
                       ▼
                 PostgreSQL (Render / Neon)
```

- The React app calls `/api/v1/...` on **its own domain**. It never contains the Render URL.
- Netlify forwards those calls to Render using the rule in `netlify.toml`.
- Because the browser only talks to Netlify, **CORS and browser blocking of `onrender.com` don't affect the app.**
- Your backend's secret key and database URL stay on Render. The frontend holds only the login token the user receives after signing in.

Your backend URL: `https://hiretrack-api-hy6y.onrender.com`

---

## 2. Backend checklist (Render)

Confirm these before you deploy the frontend:

| Check | Expected |
| --- | --- |
| `https://hiretrack-api-hy6y.onrender.com/health` | `{"status":"ok",...}` |
| `https://hiretrack-api-hy6y.onrender.com/ready` | `{"status":"ready","database":"ok"}` |
| Render service status | **Live** |
| `PYTHON_VERSION` | `3.13.5` (set in `render.yaml`) |
| `DATABASE_URL` | starts with `postgresql+psycopg2://` (handled in `app/core/config.py`) |

No CORS changes are needed. The proxy makes all requests same-origin.

---

## 3. Deploy the frontend on Netlify

### Option A: from GitHub (recommended, auto-deploys on push)

1. Put the `frontend-react` folder in your repo. For example, place it at `frontend-react/` next to `app/`. Or make it its own repo.
2. Netlify → **Add new site → Import an existing project** → pick the repo.
3. Set these build settings:

   | Setting | Value |
   | --- | --- |
   | Base directory | `frontend-react` (leave empty if it's its own repo) |
   | Build command | `npm run build` |
   | Publish directory | `dist` |

   Netlify reads these from `netlify.toml` automatically, so they should already be filled in.
4. **Deploy site.** You get `https://<name>.netlify.app`.

### Option B: drag and drop (no Git)

Run `npm run build` locally, then drag the `dist/` folder onto **app.netlify.com/drop**.
Note: drag-and-drop deploys **don't** read `netlify.toml`, so the `/api` proxy won't be active.
Use Option A for the working proxy, or add the `_redirects` line from section 7 to `dist/`.

---

## 4. The proxy rule (`netlify.toml`)

```toml
[[redirects]]
  from = "/api/*"
  to = "https://hiretrack-api-hy6y.onrender.com/api/:splat"
  status = 200
  force = true
```

**If your Render URL ever changes**, edit only this line and redeploy. Nothing else in the app needs changing.

---

## 5. Local development

You need two terminals.

**Terminal 1: the backend**
```bash
cd HireTrack
# .env must contain DATABASE_URL and SECRET_KEY
uvicorn app.main:app --reload
```

**Terminal 2: the frontend**
```bash
cd frontend-react
npm install
npm run dev
```

Open `http://localhost:5173`. The dev server forwards `/api` to `http://127.0.0.1:8000` by default.

To test against the live Render backend instead:
```bash
VITE_API_TARGET=https://hiretrack-api-hy6y.onrender.com npm run dev
```

Set `VITE_API_TARGET` in your shell only. It is never placed in the built app.

---

## 6. Test the connection

1. Open your Netlify site.
2. Click **Create account**, enter a name, email, and a password of at least 8 characters.
3. Sign in. You should land on the dashboard.
4. Click **New application**, add one, and confirm it appears.
5. Click the application, change its status, and confirm the status history updates.

If something fails, see section 8.

---

## 7. What the app does

| Area | Behavior |
| --- | --- |
| Sign in / Create account | One shared form. Typed email and password **carry over** when you switch tabs. |
| Sessions | Login token is stored in `localStorage` (`ht_token`). Expired sessions return you to sign-in. |
| Dashboard | Totals, response rate, in-pipeline count, follow-up count, status bars, recent applications. |
| Applications | Search, status filter, sort, pagination (10 per page), add, edit, delete, status change. |
| Details | Slide-over panel with notes and status history. |
| Responsive | Phones: stacked layout and card lists, with a menu drawer. Tablets: two-column stats and a table. Desktop: fixed sidebar, four-column stats, and a full table. |
| No demo data | The app never shows sample records. If the server is unreachable, you see a clear error. |

If Netlify isn't serving `_redirects` rules (for example after a drag-and-drop deploy), add this single line to `public/_redirects` or `dist/_redirects`:
```
/api/*  https://hiretrack-api-hy6y.onrender.com/api/:splat  200
```

---

## 8. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| "Can't reach the server right now" | Render is waking up (free tier sleeps after 15 minutes) | Wait about 60 seconds and try again. Use UptimeRobot to keep it awake. |
| Same message after several minutes | Render service is down, or the proxy rule is missing | Check `/health` on the Render URL. Check `netlify.toml` and redeploy. |
| `404` on `/api/...` | Proxy rule not active (drag-and-drop deploy, or wrong base directory) | Deploy through Git, or add the `_redirects` line from section 7. |
| "Invalid email or password" | Wrong credentials, or the account doesn't exist | Use **Create account** first. |
| "An account with this email already exists" | Duplicate registration | Switch to **Sign in**. Your typed email stays filled in. |
| `401` on dashboard after some time | Token expired (30 minutes) | Sign in again. |
| Build fails on Netlify | Wrong base directory or Node version | Base directory must be `frontend-react`. `netlify.toml` sets Node 20. |
| Blank page after refresh on a sub-page | SPA fallback missing | Already handled by the second redirect in `netlify.toml`. |

---

## 9. Security notes

- The backend address is hidden from the UI and from the app's code, and requests go through your Netlify domain. Someone who inspects network traffic can still see the `/api/v1/...` paths, which is normal for any web app.
- Real security comes from the backend: passwords are hashed, every request needs a valid token, and each user only sees their own applications.
- Keep `SECRET_KEY` and `DATABASE_URL` only in Render's environment settings. Never put them in the frontend.
- Tokens in `localStorage` are readable by JavaScript on the same site. Keep dependencies updated and avoid adding third-party scripts you don't trust.

---

## 10. Project structure

```
frontend-react/
├── CONNECT.md              ← this guide
├── netlify.toml            ← build settings + /api proxy to Render
├── vite.config.js          ← local dev proxy (not used in production)
├── index.html
├── package.json
└── src/
    ├── main.jsx
    ├── App.jsx             ← shows sign-in or the app
    ├── index.css           ← Tailwind entry
    ├── lib/
    │   ├── api.js          ← every backend call, all under /api/v1
    │   └── format.js       ← statuses, dates, colors
    ├── context/
    │   ├── AuthContext.jsx ← sign in, sign up, session restore
    │   └── ToastContext.jsx
    ├── components/
    │   ├── AppShell.jsx    ← sidebar (desktop) + menu drawer (mobile)
    │   ├── ApplicationForm.jsx
    │   ├── ApplicationDrawer.jsx
    │   └── ui.jsx          ← buttons, inputs, modal, badges
    └── pages/
        ├── AuthPage.jsx
        ├── DashboardPage.jsx
        └── ApplicationsPage.jsx
```

The older single-file `index.html` in `hiretrack-deploy/frontend/` is superseded by this React app and can be retired.
