# OPSMIND --- AI-Powered Incident Response Agent

> **Incident Intelligence for faster, safer, and more explainable
> incident resolution.**

OPSMIND is an AI-powered incident response platform that helps operators
move from an incoming alert to investigation, evidence-backed analysis,
controlled remediation, verification, resolution, and an auditable
incident report.

## Live Application

- **Production Frontend (Vercel):** [https://opsmind-incident-platform.vercel.app](https://opsmind-incident-platform.vercel.app)
- **Production Backend API (Render):** [https://devnovate-incident-response-agent.onrender.com](https://devnovate-incident-response-agent.onrender.com) (`GET /api/health`, Swagger `/docs`)
- **Production Health Check (via Vercel Proxy):** [opsmind-incident-platform.vercel.app/api/v1/health](https://opsmind-incident-platform.vercel.app/api/v1/health)

## Repository

**Source Code:**
https://github.com/Megha-gbs/Devnovate_Incident_response_Agent

**Backend Documentation:**
https://github.com/Megha-gbs/Devnovate_Incident_response_Agent/blob/main/backend/README.md

------------------------------------------------------------------------

## ✨ What OPSMIND Does

OPSMIND brings the incident investigation workflow into one structured
system:

``` text
Alert / Incident
       ↓
Incident Intake
       ↓
Investigation
       ↓
Evidence Collection
       ↓
AI Analysis
       ↓
Recommended Action
       ↓
Human Approval
       ↓
Controlled Execution
       ↓
Verification
       ↓
Resolution
       ↓
Report + Audit Timeline
```

The AI does not directly execute arbitrary commands or independently
modify infrastructure. Recommended remediation actions pass through an
explicit human approval step before execution.

## 🧠 Core Capabilities

### Incident Intelligence

-   Create and manage incidents
-   Track incident lifecycle and severity
-   View incident details and current state
-   Maintain a structured incident timeline

### AI-Assisted Investigation

-   Collect simulated operational evidence
-   Analyze logs and metrics
-   Produce structured analysis
-   Distinguish observed evidence from inferred information and
    hypotheses
-   Generate recommended remediation actions

### Human-in-the-Loop Remediation

``` text
Recommendation
      ↓
AWAITING_APPROVAL
      ↓
Approve / Reject
      ↓
Execute approved action
      ↓
Verify recovery
```

### Verification & Resolution

After an approved action is executed, OPSMIND verifies the simulated
environment and moves the incident toward resolution when recovery is
confirmed.

### Auditability

The system maintains a timeline of agent and operator events so the
incident journey can be reviewed after resolution.

### Knowledge & Intelligence

-   **Hindsight Cloud (`org-incident-memory`):** Uses `hindsight-client>=1.3.0` to recall similar historical incidents during analysis and retain post-resolution lessons and insights (with secret/PII sanitization).
-   **Local Historical Fallback:** Automatically falls back to the 30 seeded historical incidents (`data/historical/incidents/*.json`) and reports degraded memory status honestly when Hindsight Cloud is unconfigured or unreachable.
-   **Post-mortem & Knowledge Retention:** Operators can author structured post-mortems (`POST /api/incidents/{id}/postmortem`) and retain reusable lessons (`POST /api/incidents/{id}/retain`) on resolved incidents.

------------------------------------------------------------------------

## 🏗️ Architecture

```mermaid
flowchart TB
    Op["Operator / Browser"] -->|"HTTPS"| NextUI["Next.js 14 App Router UI (Vercel)<br/>Black / Grey / Gold Theme"]
    NextUI -->|"baseRequest() -> /api/v1/*"| Proxy["Next.js Server API Proxy<br/>[...path]/route.ts & backendProxy.ts<br/>Injects Bearer OPERATOR_API_KEY"]

    subgraph Render["Render Backend (FastAPI)"]
        Proxy -->|"HTTPS -> /api/* + Bearer Auth"| Auth["require_operator() Gate<br/>backend/app/core/security.py"]
        Auth --> Routers["FastAPI Routers<br/>incidents, analysis, actions, alerts,<br/>reports, demo, stream (SSE), health"]

        Routers --> Service["IncidentService<br/>incident_service.py"]
        Routers --> Agent["IncidentAgent<br/>incident_agent.py"]

        Agent --> Inv["Investigator<br/>investigator.py"]
        Agent --> Anl["Analyzer<br/>analyzer.py"]
        Agent --> Rsp["Responder<br/>responder.py"]
        Agent --> Rep["Reporter<br/>reporter.py"]

        Inv --> Tools["Investigation Tools<br/>log_search, service_status,<br/>system_metrics, history"]
        Rsp -->|"Human Approval Required"| Rem["run_remediation()<br/>remediation.py (Allowlisted)"]
        Tools --> Sim["Simulation Store<br/>simulation.py"]
        Rem --> Sim

        Anl --> Groq["GroqService<br/>groq_service.py"]
        Anl -->|"On GroqUnavailable / ParseError"| Fallback["heuristic_analysis()<br/>fallback.py"]

        Routers -->|"Recall before analysis"| Memory["Hindsight Memory Layer<br/>memory.py & client.py"]
        Service -->|"Retain on resolve / retain"| Memory
        Memory -->|"HINDSIGHT_API_KEY +<br/>hindsight-client"| Cloud["Hindsight Cloud<br/>Bank: org-incident-memory"]
        Memory -->|"Unconfigured / Error Fallback"| LocalMem["LocalIncidentMemoryBank<br/>local_store.py (30 Incidents)"]

        Service --> DB[("SQLAlchemy + SQLite WAL<br/>incident_agent.db<br/>(PostgreSQL-compatible URL)")]
        Service --> Bus["EventBus SSE<br/>event_bus.py"]
    end
```

### Component Responsibilities

| Layer | Actual Files | Responsibility |
|---|---|---|
| **Frontend** | `frontend/src/app/page.tsx`, `frontend/src/app/incidents/page.tsx`, `frontend/src/app/incidents/new/page.tsx`, `frontend/src/app/incidents/[incidentId]/page.tsx`, `frontend/src/components/**`, `frontend/src/hooks/**`, `frontend/src/lib/api/client.ts` | Black/grey/gold App Router UI for dashboard, incident directory, intake, AI analysis, resolution, post-mortem, and knowledge retention; calls `/api/v1/*` via `baseRequest()`. |
| **API Proxy** | `frontend/src/app/api/v1/[...path]/route.ts`, `frontend/src/lib/server/backendProxy.ts`, `frontend/src/app/api/v1/health/route.ts`, `frontend/src/app/api/v1/incidents/**` | Server-side Next.js handlers mapping `/api/v1/*` to `${BACKEND_API_URL}/api/*`, injecting `OPERATOR_API_KEY` as a `Bearer` token, and returning `502`/`503` when the backend is unreachable or unconfigured. |
| **Backend API** | `backend/app/main.py`, `backend/app/api/__init__.py`, `backend/app/api/{health,incidents,analysis,actions,alerts,reports,demo,stream}.py` | FastAPI app exposing `/api/*` REST endpoints, `APIResponse` envelopes, CORS middleware, `AppError` handlers, and SSE streaming (`/api/incidents/{id}/events`). |
| **Agent** | `backend/app/agents/incident_agent.py`, `backend/app/agents/investigator.py`, `backend/app/agents/analyzer.py`, `backend/app/agents/responder.py`, `backend/app/agents/reporter.py` | Orchestrates investigation, AI analysis, approval-gated action recommendation, controlled execution + metric verification, and stored-state report generation. |
| **Investigation Tools** | `backend/app/tools/{log_search,service_status,system_metrics,history,remediation}.py`, `backend/app/services/{action_service,simulation}.py` | Collects simulated scenario telemetry (logs, metrics, service status, deployment history) or submitted logs, and executes allowlisted simulated remediations. |
| **AI Integration** | `backend/app/services/groq_service.py`, `backend/app/agents/fallback.py`, `backend/app/schemas/analysis.py` | Calls Groq (`chat.completions.create` with `response_format={"type": "json_object"}`), validates output with `AgentAnalysis`, and falls back to `heuristic_analysis()` on failure. |
| **Memory Integration** | `backend/app/hindsight/{client,memory,formatter,local_store,exceptions}.py`, `backend/app/agent/query_builder.py` | Builds structured recall queries (`build_recall_query`), calls Hindsight Cloud (`org-incident-memory`) via `hindsight-client`, sanitizes retained content, and falls back to `local_memory_bank` with explicit `degraded` reporting. |
| **Database** | `backend/app/db/{session,base,init_db}.py`, `backend/app/models/{incident,action,timeline}.py` | SQLAlchemy ORM models (`Incident`, `RecommendedAction`, `TimelineEvent`) on SQLite WAL (`PRAGMA foreign_keys=ON`, `journal_mode=WAL`), seeding 30 historical incidents from `data/historical/incidents/*.json`. |
| **Security** | `backend/app/core/security.py`, `backend/app/core/config.py`, `backend/app/core/exceptions.py`, `backend/app/schemas/common.py` | Enforces `OPERATOR_API_KEY` (`401`/`503` in production), `ALLOWED_REMEDIATIONS` action allowlist, `ALLOWED_TRANSITIONS` state machine (`409` on invalid transitions), and secret redaction. |
| **Deployment** | `render.yaml`, `vercel.json`, `frontend/vercel.json`, `backend/requirements.txt`, `frontend/.env.example`, `backend/.env.example` | Configures Render Python backend (`uvicorn app.main:app --app-dir backend`) and Vercel Next.js frontend (`npm --prefix frontend run build`). |

### Important Design Boundaries

- **Frontend-to-Backend Routing:** Browser code in `client.ts` only calls same-origin `/api/v1/*`. Next.js server routes strip `/api/v1` and proxy to `${BACKEND_API_URL}/api/*`, returning `503` if `BACKEND_API_URL` is unset (unless `NEXT_PUBLIC_USE_MOCK_API=true`) and `502` if the backend is unreachable.
- **Operator Authentication & Key Isolation:** `require_operator()` in `backend/app/core/security.py` protects all routers except `/api/health` (`401` on invalid/missing token when `OPERATOR_API_KEY` is set; `503` in `production` if unset). `OPERATOR_API_KEY`, `GROQ_API_KEY`, and `HINDSIGHT_API_KEY` stay server-side only and are never exposed via `NEXT_PUBLIC_*`.
- **Evidence vs. AI Conclusions:** `Investigator.collect()` gathers logs and metrics without calling the LLM; `Analyzer.analyze()` validates LLM output into `evidence` items tagged `observed`, `inferred`, or `hypothesis`, separating direct observations from `suspected_root_cause`.
- **Human-in-the-Loop & Execution Allowlist:** `Responder.recommend()` always sets `requires_approval=True` and transitions active incidents to `AWAITING_APPROVAL`. `IncidentAgent.execute_action()` requires `action.status == "approved"` and validates `assert_action_allowed()` against `ALLOWED_REMEDIATIONS`; no arbitrary shell execution exists.
- **Hindsight Precedent vs. Model Reasoning:** `POST /api/incidents/{id}/analyze` performs one `recall_memories()` call before `Analyzer.analyze()`, passing recalled items as `historical_memories` context while keeping `memory` metadata and `memory_degraded` flags outside the LLM output.
- **Graceful Degradation:** When `GROQ_API_KEY` is unset or Groq fails, `Analyzer` falls back to `heuristic_analysis()` and marks `fallback_used=True`. When Hindsight Cloud is unconfigured or fails, `recall_memories()` falls back to `local_memory_bank` with `degraded=True`, and `retain_knowledge()` / `resolve_incident()` record `"Knowledge retention degraded"` in the timeline rather than pretending Cloud succeeded.
- **Persistence & Audit Trail:** `IncidentService` persists incidents, `RecommendedAction` rows, `TimelineEvent` audit records, `investigation_data`, `postmortem_data`, and `knowledge_entry` in SQLite (or PostgreSQL via `DATABASE_URL`). `RESOLVED` incidents cannot be re-investigated (`409`) or transitioned back to `INVESTIGATING`/`ANALYZING`/`AWAITING_APPROVAL`, while `POST /api/incidents/{id}/analyze` preserves `RESOLVED` status. *(Note: On Render's free tier, SQLite storage is ephemeral across restarts; PostgreSQL with migrations is a planned improvement.)*

------------------------------------------------------------------------

## 🔄 Incident Lifecycle

``` text
NEW
 ↓
ACKNOWLEDGED
 ↓
INVESTIGATING
 ↓
ANALYZING
 ↓
AWAITING_APPROVAL
 ↓
REMEDIATING
 ↓
VERIFYING
 ↓
RESOLVED
```

Additional states:

``` text
ESCALATED
FAILED
```

Evidence is classified as: - **Observed** --- directly supported by
collected evidence - **Inferred** --- derived from available evidence -
**Hypothesis** --- suspected but not confirmed

------------------------------------------------------------------------

## 🧩 Technology Stack

  Layer                  Technology
  ---------------------- -------------------------------------------------------
  Frontend               Next.js 14 (App Router), React 18, TypeScript
  Styling                Tailwind CSS (black/grey/gold dark theme)
  Frontend API Proxy     Next.js Route Handlers (`/api/v1/*` → `/api/*`)
  Backend                FastAPI (`uvicorn`)
  Language               Python 3.11
  Database               SQLAlchemy + SQLite (WAL mode)
  Production DB Option   PostgreSQL (requires `psycopg` driver + `DATABASE_URL`)
  Validation             Pydantic v2
  AI                     Groq (`groq>=0.13.0`) with deterministic heuristic fallback
  Memory                 Hindsight Cloud (`hindsight-client>=1.3.0`, `org-incident-memory`) + local fallback
  Auth                   `OPERATOR_API_KEY` Bearer token (enforced in production)
  Realtime               Server-Sent Events (SSE)
  Testing                `pytest` + FastAPI `TestClient`, ESLint, `tsc`, `next build`
  Deployment             Render (Backend) + Vercel (Frontend)

------------------------------------------------------------------------

## 📁 Project Structure

``` text
Devnovate_Incident_response_Agent/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   ├── agents/
│   │   ├── services/
│   │   ├── tools/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── db/
│   │   ├── core/
│   │   └── utils/
│   ├── data/
│   ├── tests/
│   ├── .env.example
│   ├── requirements.txt
│   └── README.md
│
└── frontend/
    └── ...
```

------------------------------------------------------------------------

# 🚀 Quick Start

## Backend

``` bash
cd backend
python -m venv .venv
```

### Windows

``` bash
.venv\Scripts\activate
```

### macOS / Linux

``` bash
source .venv/bin/activate
```

Install dependencies:

``` bash
pip install -r requirements.txt
```

Create environment configuration:

### Windows

``` bash
copy .env.example .env
```

### macOS / Linux

``` bash
cp .env.example .env
```

Start the backend:

``` bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend:

``` text
http://127.0.0.1:8000
```

API documentation:

``` text
http://127.0.0.1:8000/docs
```

------------------------------------------------------------------------

# 🔐 Environment Configuration

### Backend (`backend/.env`)

  Variable                  Purpose
  ------------------------- ------------------------------------------------------------------
  `APP_ENV`                 `development` or `production` (enforces `OPERATOR_API_KEY` in prod)
  `OPERATOR_API_KEY`        Bearer token required for `/api/*` endpoints when set or in production
  `GROQ_API_KEY`            Groq API key (uses deterministic heuristic fallback if unset)
  `GROQ_MODEL`              Groq model identifier (default `openai/gpt-oss-120b`; `llama-3.3-70b-versatile` in `render.yaml`)
  `HINDSIGHT_API_KEY`       Hindsight Cloud API key (uses local 30-incident memory bank if unset)
  `HINDSIGHT_BASE_URL`      Hindsight API base URL (default `https://api.hindsight.vectorize.io`)
  `HINDSIGHT_BANK_ID`       Organizational memory bank ID (default `org-incident-memory`)
  `DATABASE_URL`            SQLAlchemy database URL (default `sqlite:///./incident_agent.db`)
  `CORS_ORIGINS`            Comma-separated allowed frontend origins
  `API_PREFIX`              Primary API prefix (default `/api`)
  `AUTO_APPROVE_LOW_RISK`   Remediation approval configuration (default `false`)

### Frontend (`frontend/.env.local` locally / Vercel Environment Variables)

  Variable                      Purpose
  ----------------------------- ------------------------------------------------------------------
  `BACKEND_API_URL`             Server-side proxy target (e.g. `http://localhost:8000` locally, or Render URL in production)
  `OPERATOR_API_KEY`            Server-side Bearer token forwarded by `/api/v1/*` proxy to FastAPI (never `NEXT_PUBLIC_*`)
  `NEXT_PUBLIC_USE_MOCK_API`    Optional `true`/`false` to enable isolated UI mock mode

Never commit `.env`, `.env.local`, or real credentials.

The deterministic analysis fallback can drive the structured incident
workflow when Groq is unavailable.

------------------------------------------------------------------------

# 🔌 API

The Next.js frontend calls same-origin `/api/v1/*` routes (`frontend/src/app/api/v1/[...path]/route.ts` and `frontend/src/lib/server/backendProxy.ts`), which forward requests server-side to FastAPI `/api/*` with `Authorization: Bearer <OPERATOR_API_KEY>`.

  Method   Endpoint                                            Purpose
  -------- --------------------------------------------------- -------------------------------------------
  GET      `/api/health`                                       Service, DB, Groq, Hindsight & auth status
  POST     `/api/incidents`                                    Create incident
  GET      `/api/incidents`                                    List incidents (supports `?status=...`)
  GET      `/api/incidents/{id}`                               Get incident details
  PATCH    `/api/incidents/{id}`                               Update incident metadata or status
  POST     `/api/alerts`                                       Convert monitoring alert into incident
  POST     `/api/incidents/{id}/investigate`                   Collect evidence (blocked on `RESOLVED`)
  POST     `/api/incidents/{id}/analyze`                       Run AI analysis + Hindsight recall (preserves `RESOLVED`)
  GET      `/api/incidents/{id}/analysis`                      Retrieve stored analysis & investigation
  POST     `/api/incidents/{id}/steps`                         Update operator investigation step status
  GET      `/api/incidents/{id}/actions`                       Retrieve recommended actions
  POST     `/api/incidents/{id}/actions/{action_id}/approve`   Approve recommended action
  POST     `/api/incidents/{id}/actions/{action_id}/reject`    Reject recommended action
  POST     `/api/incidents/{id}/actions/{action_id}/execute`   Execute approved action & verify recovery
  GET      `/api/incidents/{id}/timeline`                      Audit timeline
  POST     `/api/incidents/{id}/resolve`                       Record root cause, resolution & retain memory
  POST     `/api/incidents/{id}/postmortem`                    Save structured post-mortem
  POST     `/api/incidents/{id}/retain`                        Retain reusable insight in Hindsight memory
  GET      `/api/incidents/{id}/report`                        Final incident report
  GET      `/api/incidents/{id}/events`                        SSE status stream
  GET      `/api/demo/scenarios`                               List demo scenarios
  GET      `/api/demo/scenarios/{id}`                          Get demo scenario details
  POST     `/api/demo/scenarios/{id}/start`                    Start demo scenario at `AWAITING_APPROVAL`

Responses use:

``` json
{
  "success": true,
  "data": {},
  "error": null
}
```

The live OpenAPI documentation at `/docs` is the authoritative HTTP
contract.

------------------------------------------------------------------------

# 🎬 Demo Scenario

Start the Payment API scenario:

``` bash
curl -X POST http://127.0.0.1:8000/api/demo/scenarios/payment-api-outage/start
```

The scenario creates an incident, investigates it, analyzes it, and
stops at human approval.

``` text
Start Scenario
      ↓
Incident Created
      ↓
Investigation
      ↓
AI Analysis
      ↓
Recommended Action
      ↓
AWAITING_APPROVAL
      ↓
Human Approval
      ↓
Execute
      ↓
Verification
      ↓
RESOLVED
      ↓
Report + Timeline
```

Approve the recommended action:

``` bash
curl -X POST http://127.0.0.1:8000/api/incidents/INCIDENT_ID/actions/ACTION_ID/approve ^
  -H "Content-Type: application/json" ^
  -d "{\"approved_by\":\"operator\",\"comment\":\"Approved\"}"
```

Then execute:

``` bash
curl -X POST http://127.0.0.1:8000/api/incidents/INCIDENT_ID/actions/ACTION_ID/execute
```

------------------------------------------------------------------------

# 🧪 Testing

### Backend (`35 passed, 0 failed`)

``` bash
cd backend
python -m pytest -v
```

Coverage includes incident creation and retrieval, validation, lifecycle
transitions, resolved-incident re-analysis, Hindsight Cloud client wiring
and unavailable-service fallback, operator key auth (`401`/`503`),
investigation tools, approval gates, remediation execution, SSE event bus,
and the end-to-end lifecycle:

### Frontend

``` bash
cd frontend
npm.cmd ci --no-audit --no-fund
npm.cmd run lint
npm.cmd exec tsc -- --noEmit
npm.cmd run build
```

``` text
Alert
 ↓
Investigate
 ↓
Analyze
 ↓
Approve
 ↓
Execute
 ↓
Verify
 ↓
Resolve
 ↓
Report
```

------------------------------------------------------------------------

# 🖥️ Frontend

- **Production Frontend (Vercel):** [https://opsmind-incident-platform.vercel.app](https://opsmind-incident-platform.vercel.app)

The Next.js 14 App Router interface uses a **black/grey/gold** dark theme and provides:

-   `/` — Incident Dashboard (live metrics, severity distribution, incident table/grid)
-   `/incidents` — Incident Directory (search, service/status/severity filters)
-   `/incidents/new` — Incident Intake form with quick templates
-   `/incidents/[incidentId]` — Incident Workspace (symptoms, logs, AI investigation, Hindsight memory matches, hypotheses, interactive investigation steps, timeline, resolution form, post-mortem authoring, and knowledge retention)

The frontend communicates with FastAPI through the same-origin `/api/v1/*`
Next.js proxy (`BACKEND_API_URL`) and distinguishes live backend errors
(`502`/`503`) from opt-in mock mode.

------------------------------------------------------------------------

# 🔒 Safety & Security

### Human approval

Recommended remediation actions require explicit approval before
execution.

### Allowlisted actions

Remediation operations are restricted to known actions.

### No arbitrary shell execution

The AI layer does not directly execute arbitrary shell commands.

### Secret protection

API keys remain in environment variables and are not returned through
API responses.

### Structured AI output

LLM output is validated using Pydantic schemas.

### Audit trail

Agent and operator actions are recorded in the incident timeline.

------------------------------------------------------------------------

# 📊 Example Incident

``` text
Incident:
Payment API error rate > 40%

Severity:
CRITICAL

Affected Service:
payment-api

Observed evidence:
- Payment API failures
- Database connection errors
- Connection pool exhaustion indicators

AI analysis:
Payment requests are failing because the database
connection pool is exhausted.

Recommended action:
Increase database connection pool capacity.

Risk:
MEDIUM

Approval:
REQUIRED
```

The workflow deliberately separates:

``` text
Observed Evidence
        ↓
Inference
        ↓
Hypothesis
        ↓
Recommended Action
        ↓
Human Approval
        ↓
Execution
        ↓
Verification
```

------------------------------------------------------------------------

# 🌐 Deployment

- **Production Frontend (Vercel):** [https://opsmind-incident-platform.vercel.app](https://opsmind-incident-platform.vercel.app)
- **Production Backend (Render):** [https://devnovate-incident-response-agent.onrender.com](https://devnovate-incident-response-agent.onrender.com)
- **Health Check URL (via Vercel Proxy):** [opsmind-incident-platform.vercel.app/api/v1/health](https://opsmind-incident-platform.vercel.app/api/v1/health)

### Vercel Frontend → Render Backend Architecture

```text
Browser → https://opsmind-incident-platform.vercel.app (Next.js 14 UI)
        → Same-origin /api/v1/* (Next.js Server Proxy)
        → Injects Authorization: Bearer <OPERATOR_API_KEY>
        → https://devnovate-incident-response-agent.onrender.com/api/* (FastAPI on Render)
```

### Verified Production Health Check Status
- **Database:** `ok` (`sqlite`)
- **Groq AI:** `configured` (`llama-3.3-70b-versatile`)
- **Hindsight:** `configured` (`hindsight_bank: org-incident-memory`, `memory_bank_count: 30`)
- **Operator Authentication:** `operator_auth_configured: true`

### Platform Environment Variables (Names Only)

| Platform | Required Variables | Optional Variables | Purpose |
|---|---|---|---|
| **Vercel (Frontend)** | `BACKEND_API_URL`, `OPERATOR_API_KEY` | `NEXT_PUBLIC_USE_MOCK_API` | Server-side proxy target (`BACKEND_API_URL`) and Bearer token (`OPERATOR_API_KEY`) forwarded to Render. |
| **Render (Backend)** | `APP_ENV`, `OPERATOR_API_KEY`, `GROQ_API_KEY`, `GROQ_MODEL`, `HINDSIGHT_API_KEY`, `HINDSIGHT_BASE_URL`, `HINDSIGHT_BANK_ID` | `DATABASE_URL` (defaults to `sqlite:///./incident_agent.db`), `CORS_ORIGINS` (only needed for direct browser calls; server-side proxy does not require CORS) | Production runtime, operator auth, Groq LLM, Hindsight Cloud (`org-incident-memory`), optional DB URL, and optional CORS. |

Never expose backend credentials or AI API keys through `NEXT_PUBLIC_*` variables, and never use `localhost` in production `BACKEND_API_URL`.

### Render Backend (`render.yaml`)

- **Root Directory:** repository root (`.`)
- **Build Command:** `pip install -r backend/requirements.txt`
- **Start Command:** `uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/api/health` (or `/api/v1/health`)

### Vercel Frontend (`vercel.json`)

- **Build / Install:** configured in root `vercel.json` (`npm --prefix frontend install`, `npm --prefix frontend run build`, output `frontend/.next`)

### Database Persistence & Known Limitations

- **SQLite on Render Free Tier:** The backend currently uses SQLite (`sqlite:///./incident_agent.db`). Render's free filesystem is ephemeral, so runtime-created incidents, post-mortems, and knowledge entries reset on redeploy or container restart (while the 30 historical incidents in `data/historical/incidents/*.json` re-seed automatically on startup).
- **Hindsight Cloud Verification:** `hindsight-client>=1.3.0` is installed in production (`"hindsight": "configured"` on `/api/v1/health`) and tested locally with mocked/fallback tests (`35 passed, 0 failed`); live end-to-end retain/recall operations against Hindsight Cloud are not claimed unless directly tested.

------------------------------------------------------------------------

# 🛠️ Troubleshooting

### Backend does not start

Verify Python:

``` bash
python --version
```

Python 3.11 is recommended.

Then:

``` bash
pip install -r requirements.txt
```

### CORS errors

Check `CORS_ORIGINS` and ensure the frontend origin is allowed.

### AI uses fallback mode

Check:

``` text
GROQ_API_KEY
GROQ_MODEL
```

### Frontend cannot reach backend

Verify:

``` text
http://127.0.0.1:8000/api/health
```

Then check the frontend API base URL.

### Action cannot execute

Remediation is intentionally approval-gated:

``` text
Recommendation
→ Approve
→ Execute
→ Verify
```

------------------------------------------------------------------------

# 🗺️ Roadmap

Potential future improvements:

-   PostgreSQL (`psycopg` + Alembic migrations) for persistent production storage beyond Render's ephemeral SQLite filesystem
-   Live end-to-end Hindsight Cloud retain/recall verification in production
-   Real log backends such as Loki or CloudWatch
-   Slack / PagerDuty integrations
-   Expanded organizational memory and incident scenarios
-   Safer dry-run automation
-   Deeper analytics and incident trends

------------------------------------------------------------------------

## OPSMIND

**Incident Intelligence**

From:

``` text
Alert → Guess → Fix → Document
```

to:

``` text
Alert
  ↓
Investigate
  ↓
Understand
  ↓
Recommend
  ↓
Approve
  ↓
Act
  ↓
Verify
  ↓
Resolve
  ↓
Learn
```

---

# 📝 Engineering Deep Dive

The primary engineering write-up on OPSMIND's incident-memory architecture is published on Medium:

**Hindsight Helped My Agent Remember What Responders Already Tried**
https://medium.com/@mohithkinthada.2006/hindsight-helped-my-agent-remember-what-responders-already-tried-b76068cca5a8?sharedUserId=mohithkinthada.2006

The article covers the core ideas behind using organizational memory in incident response:

- **Hindsight `retain()` and `recall()` lifecycle:** Capturing post-incident lessons (including failed or ineffective attempts) after resolution and retrieving them during new investigations.
- **Pre-analysis retrieval:** Querying relevant historical incidents before AI analysis so past context informs root-cause reasoning.
- **Similarity vs. true relevance:** Distinguishing superficially similar incidents from genuinely relevant precedents.
- **Evidence & incident-ID provenance:** Keeping retrieved memory identifiers and citations grounded outside the language model rather than letting the model invent references.
- **Empty-memory fallback behavior:** Ensuring investigations remain useful via a deterministic first-principles baseline when Hindsight returns no matches or is unavailable.
- **Human evaluation & safe remediation:** Keeping remediation approval human-in-the-loop rather than allowing autonomous execution.

*(Note: Technical examples in the article illustrate these design principles and should not be assumed to match every detail of the currently deployed application.)*
