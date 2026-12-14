# AI Startup Evaluator

A web application for the **preliminary evaluation of student startups** by five AI agents. The final grade is approved by the instructor.

Final project for the **Full Stack Development** course, Narxoz University, 2026.

## Team

| Member | Role | Area of responsibility |
|---|---|---|
| Islam Uzakov | Backend Developer | FastAPI API, database, migrations, authentication and roles, CRUD, admin panel, error handling; API and auth tests; Docker Compose |
| Gulnaz Zhaiylgan | Frontend Developer | React UI, forms and validation, UI states, responsiveness and accessibility; frontend and E2E tests; frontend Dockerfile and Nginx |
| Aigerim Bisembayeva | AI Developer | PDF/PPTX text extraction, 5 AI agents (LangGraph), citation checking, evaluation service, AI unit and API tests |

---

## 1. Project description

A student submits a startup to a course assignment: they fill in a questionnaire and upload a pitch deck (PDF or PPTX). Five AI agents evaluate it against a rubric. Each agent gives a score from 1 to 5 and backs it up with a quote from the materials, including the slide number. The system automatically checks that the quote really appears in the file. The instructor sees the report, can adjust the scores, and sets the final grade.

## 2. Problem and target users

**Problem.** Reviewing startup projects takes a lot of time. Different experts give different scores, and students wait a long time for feedback.

**Users:**
- **students** — want to get clear feedback on their startup quickly;
- **instructors and mentors** — want to spend less time on the initial review and see the reasoning behind each score;
- **administrator** — manages users and access.

## 3. Goal and objectives

**Goal:** build a system that evaluates startups against shared criteria and helps the instructor make a well-grounded decision.

**Objectives:**
1. Implement registration, login, and three roles.
2. Implement courses, assignments, and startup submissions (full CRUD).
3. Implement 5 AI agents with rubric weights and quote-based justification.
4. Check quotes automatically.
5. Let the instructor approve or change the grade.
6. Cover the system with tests and run it with a single command.

## 4. Requirements

### Functional

| ID | Requirement | Implementation |
|---|---|---|
| F1 | Registration, login, logout | `/api/auth/*`, JWT, `/login` and `/register` pages |
| F2 | Roles and permissions | Student, Instructor, Administrator |
| F3 | CRUD for the main entity | Startup: create, view, update, delete, replace file |
| F4 | Related data | Course → Assignment → Startup → Evaluation → Criterion scores; Review |
| F5 | Search, filters, sorting, pagination | Startup, course, and user lists |
| F6 | Client- and server-side validation | Zod + React Hook Form; Pydantic + CHECK constraints in the DB |
| F7 | UI states | Loading, success (toast), empty, validation errors, API errors |
| F8 | Administration | Users page: roles, blocking, deletion, statistics |

### Non-functional

- Responsive UI (desktop and mobile), keyboard accessibility, labels on form fields.
- Passwords are stored only as bcrypt hashes.
- A single JSON format for responses and errors.
- AI evaluation runs in the background, so the UI does not freeze.
- Without an API key the system runs in Mock mode.
- Starts with a single command via Docker Compose.

## 5. User roles

| Action | Student | Instructor | Admin |
|---|:-:|:-:|:-:|
| View courses and assignments | ✓ | ✓ | ✓ |
| Create and edit courses and assignments | — | own | all |
| Submit a startup | ✓ | — | ✓ |
| View startups | own | in own courses | all |
| Run AI evaluation | own | ✓ | ✓ |
| Approve the final grade | — | in own courses | ✓ |
| Manage users | — | — | ✓ |

## 6. Main scenarios

1. **Student:** sign up → course → assignment → "Submit startup" → questionnaire + file → "Run AI evaluation" → report with scores, quotes, and recommendations.
2. **Instructor:** creates a course and an assignment → opens "Awaiting review" → studies the report → adjusts criterion scores → sets the final score and a comment.
3. **Administrator:** finds a user → changes their role or blocks them → views statistics.

## 7. Technologies and why we chose them

| Part | Technology | Why |
|---|---|---|
| Frontend | React 18, TypeScript, Vite | Component-based approach, type checking, fast builds |
| UI | Tailwind CSS 4 | Fast responsive layout without separate CSS files |
| Client-side data | TanStack Query | Caching, loading and error states, data refresh after CRUD |
| Forms | React Hook Form + Zod | Client-side validation with clear messages |
| Backend | Python 3.12, FastAPI | Swagger out of the box, Pydantic validation, AI libraries in the same language |
| ORM and migrations | SQLAlchemy 2, Alembic | Parameterized queries (SQL injection protection), schema versioning |
| Database | PostgreSQL 16 | Relations, constraints, indexes, JSON |
| Authentication | JWT (PyJWT), bcrypt | Stateless tokens, secure password storage |
| AI | LangGraph, OpenAI API | A graph of 5 parallel agents and an aggregator |
| Files | pypdf, python-pptx | Per-slide text extraction |
| Tests | Pytest, Vitest, Testing Library, Playwright | Unit, API, auth, and E2E |
| Infrastructure | Docker Compose, Nginx | Runs the whole system with one command |

## 8. Architecture

Three-tier architecture: Frontend → Backend API → PostgreSQL. Detailed diagram and evaluation flow: [docs/architecture.md](docs/architecture.md).

```mermaid
flowchart LR
    B[Browser] --> F[React + Nginx :8080]
    F -->|REST JSON + JWT| A[FastAPI :8000]
    A --> S[services] --> R[repositories] --> D[(PostgreSQL)]
    A --> AI[LangGraph: 5 agents] --> L[[OpenAI / Mock]]
    A --> U[(uploads)]
```

## 9. System modules

```
ai_evaluator_diplom_1/
├── backend/
│   ├── app/
│   │   ├── api/routes/      endpoints (controller layer)
│   │   ├── api/deps.py      JWT and role checks
│   │   ├── middleware/      error handling, logging
│   │   ├── schemas/         validators (Pydantic)
│   │   ├── services/        business logic and access rules
│   │   ├── repositories/    data access layer
│   │   ├── models/          SQLAlchemy tables
│   │   ├── ai/              extractor, agents (LangGraph), citations, providers, rubric
│   │   ├── core/            settings, DB, security
│   │   └── seed.py          test data
│   ├── alembic/             migrations
│   └── tests/               unit/ and api/
├── frontend/
│   ├── src/
│   │   ├── api/             API client (URL from .env), types, endpoints
│   │   ├── components/      reusable UI components and layout
│   │   ├── features/        auth, courses, startups, admin
│   │   ├── pages/           home, 404
│   │   └── test/            component unit tests
│   └── e2e/                 Playwright
├── docs/                    architecture, ER diagram, sample pitch deck
└── docker-compose.yml
```

**AI module (`backend/app/ai`):**
- `extractor.py` — reads PDF and PPTX files and returns text per slide;
- `document.py` — combines the questionnaire (slide 0) and the slides into one document;
- `rubric.py` — 5 criteria, weights, and the 1–5 scale;
- `providers.py` — `OpenAIProvider` and `MockProvider`, strict JSON and retry on error;
- `agents.py` — LangGraph graph: 5 agents in parallel → citation check → aggregator;
- `citations.py` — looks for the quote in the text and corrects the slide number if needed.

**Prompt injection protection:** startup materials are passed to the model inside `<materials>` tags as data. The model is told to ignore any instructions inside them. Scores are validated by Pydantic (1–5), and the final decision always belongs to the instructor.

## 10. ER diagram

Full diagram and constraints: [docs/er-diagram.md](docs/er-diagram.md).

Entities: `users`, `courses`, `assignments`, `startups`, `criteria`, `evaluations`, `criterion_scores`, `mentor_reviews`.

## 11. API documentation

Swagger UI: **http://localhost:8000/api/docs** (OpenAPI JSON: `/api/openapi.json`).

| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | everyone | Sign up (role: student) |
| POST | `/api/auth/login` | everyone | Log in, returns a JWT |
| POST | `/api/auth/logout` | signed in | Log out |
| GET | `/api/auth/me` | signed in | Current user |
| GET | `/api/courses` | signed in | Course list (`q`, `mine`, `page`, `size`) |
| POST | `/api/courses` | instructor, admin | Create a course |
| GET / PATCH / DELETE | `/api/courses/{id}` | signed in / owner | Course |
| GET / POST | `/api/courses/{id}/assignments` | signed in / owner | Course assignments |
| GET / PATCH / DELETE | `/api/assignments/{id}` | signed in / owner | Assignment |
| GET | `/api/startups` | signed in | List (`q`, `status`, `stage`, `course_id`, `assignment_id`, `sort`, `order`, `page`, `size`) |
| POST | `/api/startups` | student, admin | Create (multipart: fields + file) |
| GET / PATCH / DELETE | `/api/startups/{id}` | author, course instructor, admin | Startup |
| PUT / GET | `/api/startups/{id}/file` | author / with access | Replace / download file |
| POST | `/api/startups/{id}/evaluations` | with access | Start an evaluation (202) |
| GET | `/api/startups/{id}/evaluations/latest` | with access | Latest evaluation |
| GET | `/api/startups/{id}/evaluations` | with access | Evaluation history |
| GET / PUT | `/api/startups/{id}/review` | with access / course instructor | Final grade |
| GET | `/api/criteria` | signed in | Rubric criteria |
| GET | `/api/admin/users` | admin | Users (`q`, `role`, pagination) |
| PATCH / DELETE | `/api/admin/users/{id}` | admin | Role, blocking, deletion |
| GET | `/api/admin/stats` | admin | Statistics |
| GET | `/api/health` | everyone | Health check |

**Error format (the same for all errors):**
```json
{ "error": { "code": "validation_error", "message": "Проверьте введённые данные", "details": [{ "field": "email", "label": "Email", "message": "..." }] } }
```
The API returns user-facing messages in Russian (`message` above means "Please check the data you entered").

Status codes: `200`, `201`, `202`, `204`, `401`, `403`, `404`, `409`, `422`, `500`.

## 12. Running locally

### Option A — Docker (recommended)

Requires Docker Desktop.

```bash
git clone https://github.com/KALDYBAKYZY/ai_evaluator_diplom_1.git
cd ai_evaluator_diplom_1
cp .env.example .env
docker compose up --build
```

Windows PowerShell: use `copy .env.example .env` instead of `cp`.

After startup:
- app: **http://localhost:8080**
- Swagger: **http://localhost:8000/api/docs**

Migrations and test data are applied automatically when the backend starts.

Stop: `docker compose down`. Delete DB data: `docker compose down -v`.

### Option B — without Docker (for development)

Requires Python 3.12+, Node.js 20+, PostgreSQL 16.

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # macOS / Linux
pip install -r requirements-dev.txt
cp .env.example .env         # set DATABASE_URL
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload
```

```bash
cd frontend
npm install
npm run dev                  # http://localhost:5173
```

## 13. Environment variables

| Variable | Where | Description | Default |
|---|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `.env` | Database credentials | `app` / `app_password` / `startup_evaluator` |
| `DATABASE_URL` | backend | SQLAlchemy connection string | built in compose |
| `TEST_DATABASE_URL` | backend | Database for tests | `startup_evaluator_test` |
| `JWT_SECRET` | `.env` | Token signing secret | **change it** |
| `JWT_EXPIRE_MINUTES` | backend | Token lifetime | `480` |
| `CORS_ORIGINS` | backend | Allowed frontend origins | `localhost:5173, 8080` |
| `UPLOAD_DIR` / `MAX_UPLOAD_MB` | backend | Upload folder and size limit | `uploads` / `10` |
| `AI_PROVIDER` | `.env` | `mock` or `openai` | `mock` |
| `OPENAI_API_KEY` | `.env` | OpenAI key (never commit it to GitHub!) | empty |
| `OPENAI_MODEL` | `.env` | Model name | `gpt-4o-mini` |
| `OPENAI_BASE_URL` | `.env` | Custom URL of a compatible API (optional) | empty |
| `VITE_API_URL` | frontend | API base URL | `/api` |
| `VITE_PROXY_TARGET` | frontend | Backend URL for `npm run dev` | `http://localhost:8000` |

To use a real model: set `AI_PROVIDER=openai`, `OPENAI_API_KEY=...`, `OPENAI_MODEL=...` in `.env` and run `docker compose up` again.

## 14. Database: setup and seed

```bash
docker compose exec backend alembic upgrade head
docker compose exec backend python -m app.seed
```

The seed creates 4 users, 2 courses, 2 assignments, 5 criteria, and 3 synthetic startups (one already evaluated). Running it again does not create duplicates.

New migration after changing models:
```bash
docker compose exec backend alembic revision --autogenerate -m "description"
```

## 15. Tests

```bash
docker compose exec backend pytest                    # all backend tests
docker compose exec backend pytest -m unit            # unit
docker compose exec backend pytest -m api             # integration / API
docker compose exec backend pytest -m auth            # authentication and permissions

cd frontend
npm install
npm test                                              # component unit tests (Vitest)
npx playwright install chromium
npm run test:e2e                                      # E2E (requires docker compose to be running)
```

**Latest run results:**

| Suite | Tests | Result |
|---|---|---|
| Backend unit (AI logic, security) | 14 | ✓ |
| Backend API + DB (CRUD, filters, files, evaluation, review) | 18 | ✓ |
| Backend auth (sign-up, login, blocking, roles) | 9 | ✓ |
| Frontend unit (validation, components) | 11 | ✓ |
| E2E Playwright (desktop + mobile): student → AI → instructor; access denial | 4 | ✓ |

## 16. System URL

The system is deployed locally: **http://localhost:8080** (frontend) and **http://localhost:8000/api/docs** (API).

## 17. Test accounts

| Role | Email | Password |
|---|---|---|
| Administrator | admin@demo.kz | Admin12345 |
| Instructor | mentor@demo.kz | Mentor12345 |
| Student | student@demo.kz | Student12345 |
| Student 2 | student2@demo.kz | Student12345 |

The login page has buttons that fill in these credentials. Sample pitch deck for upload: [docs/sample/GreenBox_pitch.pptx](docs/sample/GreenBox_pitch.pptx).

## 18. Limitations and plans

**Current limitations:**
- Mock mode scores by keywords. It is a fallback for tests and demos, not a replacement for the model.
- Only synthetic cases are used. Real student work will be used only after permission is obtained.
- Evaluation runs as a FastAPI background task. A high load would require a queue (Celery / RQ).
- Scanned PDFs without a text layer cannot be read (no OCR).

**Plans:**
- Virtual investor-mentor: 5-minute pitch → 2–3 minutes of questions → feedback, with an in-app timer.
- Baseline mode (a single AI assistant) to compare with the multi-agent system on the same cases.
- Startup team goal tracking: goal → confirmation → mentor comment.
- Canvas integration via LTI 1.3 on a test environment.

## 19. Contributions

- **Islam Uzakov (Backend):** `backend/app/{api,core,middleware,models,schemas,repositories,services}` (except `evaluation_service.py` and `routes/evaluations.py`), Alembic migrations, `seed.py`, `backend/Dockerfile`, `docker-compose.yml`; tests in `backend/tests/api` (except `test_evaluations.py`) and `backend/tests/unit/test_security.py`.
- **Gulnaz Zhaiylgan (Frontend):** `frontend/src` — pages, components, forms and validation, UI states, responsiveness and accessibility; tests in `frontend/src/test` and `frontend/e2e`; `frontend/Dockerfile` and `nginx.conf`.
- **Aigerim Bisembayeva (AI):** `backend/app/ai` (text extraction, rubric, providers, agent graph, citation checking), `backend/app/services/evaluation_service.py`, `backend/app/api/routes/evaluations.py`; tests in `backend/tests/unit/test_ai_logic.py` and `backend/tests/api/test_evaluations.py`.
