# BriefReady Round 2 Deployment Guide (Neon PostgreSQL, Render & Vercel)

This guide covers deploying BriefReady with secure HTTP-only cookie authentication and Neon PostgreSQL project persistence while keeping the main AI brief-generation workflow open to guest users.

---

## Required Environment Variables

### Backend (`backend/.env` or Render Dashboard → Environment)
| Variable | Required | Description | Example / Recommended |
|---|---|---|---|
| `GEMINI_API_KEY` | Yes (for live AI) | Google Gemini API key | `AIza...` |
| `GEMINI_MODEL` | No | Gemini model ID | `gemini-3.5-flash-lite` |
| `DATABASE_URL` | Yes (for auth & save) | Neon PostgreSQL connection string (SSL required) | `postgresql://user:pass@ep-xxx.aws.neon.tech/briefready?sslmode=require` |
| `CORS_ORIGINS` | Yes (prod) | Exact comma-separated frontend origins (no trailing slash) | `https://briefready.vercel.app` |
| `ENVIRONMENT` | Yes (prod) | Enables secure cookie defaults | `production` |
| `SESSION_COOKIE_NAME` | No | Name of the HTTP-only session cookie | `briefready_session` |
| `SESSION_EXPIRE_DAYS` | No | Session lifetime in days | `7` |
| `COOKIE_SECURE` | No | Send cookie only over HTTPS (`true` in prod, `false` on localhost) | `true` |
| `COOKIE_SAMESITE` | No | `none` for cross-origin Vercel→Render; `lax` for localhost or Vercel `/api` proxy | `none` (or `lax`) |
| `COOKIE_DOMAIN` | No | Leave empty unless sharing cookies across subdomains | *(empty)* |
| `AUTH_RATE_LIMIT_ENABLED` | No | Enable sliding-window auth rate limiting | `true` |
| `AUTH_LOGIN_MAX_ATTEMPTS` | No | Max login attempts per IP per window | `10` |
| `AUTH_LOGIN_WINDOW_SECONDS` | No | Login rate-limit window (seconds) | `300` |
| `AUTH_REGISTER_MAX_ATTEMPTS` | No | Max register attempts per IP per window | `5` |
| `AUTH_REGISTER_WINDOW_SECONDS` | No | Register rate-limit window (seconds) | `900` |

### Frontend (`frontend/.env` or Vercel Dashboard → Environment Variables)
| Variable | Required | Description | Example |
|---|---|---|---|
| `VITE_API_BASE_URL` | Yes (direct Render calls) | Public URL of FastAPI backend (leave empty if using a Vercel `/api` rewrite proxy) | `https://briefready-api.onrender.com` |

> **Security:** Never commit `.env` files, `DATABASE_URL`, or `GEMINI_API_KEY` to GitHub. Never prefix secrets with `VITE_`.

---

## Step 1: Set Up Neon PostgreSQL & Run Migrations
1. Create a free project at [Neon Console](https://console.neon.tech).
2. Create a database (e.g., `briefready`) and copy the **pooled** or **direct** PostgreSQL connection string (`postgresql://...?sslmode=require`).
3. Apply the schema using **either** Alembic (recommended) or the SQL script:

**Option A — Alembic migration (Windows PowerShell):**
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
$env:DATABASE_URL="postgresql://user:password@ep-xxx.aws.neon.tech/briefready?sslmode=require"
alembic upgrade head
```

**Option B — Neon SQL Editor:**
Open `backend/migrations/0001_initial.sql`, paste its contents into the Neon SQL Editor, and click **Run**.

This creates three tables with foreign keys, unique constraints, cascade deletes, and indexes:
- `users` (`id`, `full_name`, `email` UNIQUE, `password_hash`, `created_at`, `updated_at`)
- `sessions` (`id`, `user_id` FK → `users.id` ON DELETE CASCADE, `token_hash` UNIQUE, `expires_at`, `created_at`)
- `projects` (`id`, `user_id` FK → `users.id` ON DELETE CASCADE, `title`, `original_request`, `brief_data` JSONB, `status`, `created_at`, `updated_at`)

---

## Step 2: Deploy Backend to Render
1. Push your code to GitHub (confirm `.gitignore` excludes `.env`, `backend/.env`, `frontend/.env`).
2. Go to [Render Dashboard](https://dashboard.render.com) → **New +** → **Web Service** (or **Blueprint** using `render.yaml`).
3. Configure:
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/api/health`
4. Add the required Environment Variables listed above (`GEMINI_API_KEY`, `DATABASE_URL`, `CORS_ORIGINS`, `ENVIRONMENT=production`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`).
5. Optional: Run `alembic upgrade head` in Render **Pre-Deploy Command** (on paid plans) or once via Render Shell / local PowerShell pointing to Neon.
6. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns:
   ```json
   {
     "status": "ok",
     "service": "BriefReady API",
     "gemini_configured": true,
     "database_configured": true
   }
   ```

---

## Step 3: Deploy Frontend to Vercel
1. Go to [Vercel Dashboard](https://vercel.com/new) and import your GitHub repository.
2. Configure:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Set Environment Variable:
   - `VITE_API_BASE_URL`: `https://<your-render-service>.onrender.com` (no trailing slash).
4. Deploy and copy your live Vercel URL (e.g., `https://briefready.vercel.app`).

---

## Step 4: Configure Production CORS & Cookies
1. Return to Render → **Environment** → set `CORS_ORIGINS` to your exact Vercel URL (no trailing slash), e.g.:
   ```text
   https://briefready.vercel.app
   ```
   Multiple origins can be comma-separated (`https://briefready.vercel.app,https://custom.domain.com`).
2. Never use `*` as `CORS_ORIGINS` because `allow_credentials=True` is required for HTTP-only cookies.
3. For direct cross-origin Vercel → Render requests, keep `COOKIE_SECURE=true` and `COOKIE_SAMESITE=none`.

### Optional First-Party Cookie Setup (Recommended for Safari / Strict Privacy Mode)
Some browsers restrict third-party cookies across different domains (`*.vercel.app` → `*.onrender.com`). To make session cookies strictly first-party:
1. Add a rewrite rule to `frontend/vercel.json` **above** the SPA catch-all:
   ```json
   { "source": "/api/:path*", "destination": "https://<your-render-service>.onrender.com/api/:path*" }
   ```
2. Leave `VITE_API_BASE_URL` empty in Vercel.
3. Set `COOKIE_SAMESITE=lax` and `COOKIE_SECURE=true` on Render.

---

## Step 5: Production Authentication & Persistence Verification Checklist
Open an **Incognito / Private** browser window at your deployed Vercel URL:
1. Confirm the landing page loads without forcing login.
2. Click **Try BriefReady**, load a sample request, and generate a brief as a guest.
3. Edit the generated brief, toggle a deliverable checkbox, copy text, and download PDF/DOCX.
4. Click **Save Project** as a guest → verify the **Sign in to save your project** modal opens.
5. Click **Create Free Account**, register with a valid email & strong password, and verify you return directly to your unsaved generated brief with all edits intact.
6. Click **Save Project**, confirm title/status, save, and verify the confirmation banner appears with **Open My Projects**.
7. Open **My Projects**, refresh the browser, verify the saved project persists with accurate counts and dates.
8. Log out, try visiting `/projects` directly → confirm redirect to `/login`.
9. Log back in, open the saved project, edit a section, toggle another checkbox, click **Save Changes**, refresh, and confirm persistence.
10. Register a second account in another browser profile/Incognito window and confirm Account B sees an empty **My Projects** list and cannot open Account A's `/projects/<id>` URL.
11. Delete a test project and confirm it is permanently removed after refresh.
