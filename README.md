# BriefReady — AI-Powered Project Requirement Analysis & Brief Generation Platform

BriefReady converts vague, incomplete, and unstructured project requests into clear, structured, editable, and evidence-backed project briefs — with secure user authentication and Neon PostgreSQL project persistence.

Instead of inventing timelines, budgets, or features, BriefReady enforces an **evidence-first pipeline**: every confirmed requirement must map to an exact verbatim quotation from the client's original input, while ambiguous phrasing, missing decisions, and contradictory instructions are explicitly surfaced for stakeholder resolution.

---

## Key Features Implemented

### 1. Evidence-Backed AI Pipeline (FastAPI + Gemini + Pydantic)
- **Strict Structured JSON Output**: Uses Google Gemini (`google-genai`) with `response_schema` and Pydantic v2 validation.
- **Untrusted Input Isolation**: Client text is wrapped inside `<untrusted_client_request>` tags to defend against prompt injection.
- **Server-Side Quote Verifier**: Every `confirmed_requirements` item is checked against `original_request`. Any item lacking a verbatim supporting quote is automatically demoted to `missing_decisions`.
- **Honest Error Handling & Explicit Demo Fallback**: When `GEMINI_API_KEY` is missing, invalid, or rate-limited, the backend returns an explicit HTTP error (`503`/`502`/`429`). A clearly labelled deterministic **Demo Mode** is available only when explicitly selected by the user.

### 2. Full 8-Section Structured Brief Workspace (+ Team Notes)
1. **Project Overview**: Editable title, purpose, summary, objectives list, and intended users.
2. **Confirmed Requirements**: Category tags, confirmation badges, and exact supporting source quotations.
3. **Unclear Wording**: Flags vague terms (e.g., `"as soon as possible"`, `"user friendly"`, `"fast"`, `"secure"`) with why they are unclear and what clarification is needed.
4. **Missing Decisions**: Prioritized (`critical`, `important`, `optional`) missing deadlines, budgets, tech stacks, auth models, hosting, and scale details.
5. **Original Request**: Preserved verbatim with interactive quote highlighting.
6. **Deliverables Checklist**: Interactive checkboxes, animated progress bar, inline edits, custom additions, and removals.
7. **Client Clarification Questions**: Prioritized (`critical`, `important`, `optional`) questions grouped by focus area.
8. **Potential Conflicts**: Side-by-side contradictory quotes (`quote_a` vs. `quote_b`), or an explicit `"No conflicts detected in the supplied request."` confirmation.
9. **Custom Team Notes**: Editable discovery notes included in clipboard copies and exports.

### 3. Guest-First Access + Secure Authentication
- **Guest Access Preserved**: Anyone can open BriefReady, paste requests, generate briefs, edit results, copy text, and export PDF/DOCX without logging in.
- **Argon2id + HTTP-Only Session Cookies**: Registration, login, and logout backed by revocable server-side sessions in PostgreSQL (`sessions` table stores SHA-256 token digests only).
- **Security Controls**: Email format validation, password policy enforcement, password visibility toggles, duplicate email rejection, sliding-window rate limiting on login/register, strict CORS origins, and zero credential exposure to frontend code.
- **Seamless Guest-to-Authenticated Save Flow**: Guests clicking **Save Project** see a prompt to sign in or create an account and return directly to their unsaved generated brief with all edits intact.

### 4. My Projects Dashboard & Neon PostgreSQL Persistence
- Stores `users`, `sessions`, and `projects` (using native PostgreSQL `JSONB` for `brief_data`) with foreign keys, unique constraints, indexes, and cascade delete behavior.
- Strict backend ownership isolation (`WHERE id = :id AND user_id = :authenticated_user_id`); `user_id` is never trusted from client payloads.
- Full CRUD dashboard with search, status filtering (`draft`, `in_review`, `approved`, `archived`), sorting, rename/status modal, delete confirmation, metrics, deliverable progress bars, and empty state with Generate Brief CTA.

### 5. Editing, Copying & Document Exports
- Live-editable brief sections, clipboard copy (complete + individual section), and dynamic PDF (`reportlab`) and DOCX (`python-docx`) exports.

---

## Tech Stack

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, Framer Motion, Lucide React
- **Backend**: Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, psycopg3, Argon2id (`argon2-cffi`), Google GenAI SDK (`google-genai`), ReportLab, python-docx
- **Database**: Neon PostgreSQL (`JSONB`)
- **Testing**: Pytest + FastAPI `TestClient`
- **Deployment Targets**: Vercel (Frontend) & Render (Backend)

---

## Local Development Setup (Windows PowerShell)

### Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit backend\.env with GEMINI_API_KEY and DATABASE_URL (Neon PostgreSQL)
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### Frontend
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Running Automated Tests
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

For full Neon PostgreSQL migration, Render, Vercel, CORS, and cookie setup instructions, see [DEPLOYMENT.md](DEPLOYMENT.md).
