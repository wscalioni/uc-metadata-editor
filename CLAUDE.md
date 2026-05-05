# UC Metadata Editor — agent context

A reusable Databricks App template for editing Unity Catalog metadata: table comments, column descriptions, tags, certification status. First customer: Fonterra (FDP). See `docs/PLAN.md` for the full plan.

## Stack

- **Frontend**: React + TypeScript + Vite + Tailwind. Single page in Phase 1; TanStack Table grid added in Phase 5.
- **Backend**: FastAPI (Python). Pattern cloned from `~/git/brickstore` (`auth.py`, `config.py` shape).
- **Compute**: Databricks Apps serverless. Phase 2+ uses a serverless SQL warehouse for `information_schema` reads and `ALTER TABLE` writes. Phase 3+ uses Lakebase Autoscaling for audit + change sessions.
- **Auth**: SSO into the App, then OBO via `X-Forwarded-Access-Token` end-to-end. UC ACLs enforce on every read and write. No service principal write fallback in MVP.

## Running locally

```bash
# Backend (in repo root)
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # adjust DATABRICKS_HOST or set DATABRICKS_CONFIG_PROFILE
uvicorn main:app --reload --port 8000 --app-dir backend
# → http://localhost:8000/api/health, /api/browse/catalogs, /docs

# Frontend (separate terminal)
cd frontend && npm install && npm run dev
# → http://localhost:5173 (proxies /api to localhost:8000)
```

In local dev the backend uses the default Databricks credential chain (env vars, CLI profile). On Databricks Apps it picks up the user's `X-Forwarded-Access-Token` and runs every UC call as that user.

## Building for deployment

```bash
cd frontend && npm install && npm run build  # outputs to backend/static/
```

`backend/main.py` mounts `backend/static/` and falls back to `index.html` for client-side routes.

## Phase 1 status

Implemented:
- `GET /api/health` — returns user email + whether OBO token is present
- `GET /api/browse/catalogs` — `WorkspaceClient.catalogs.list()` filtered through `ALLOWED_CATALOGS`
- React `Browse` page that renders the catalog list plus an OBO indicator

Phase 1 deliberately uses the SDK `catalogs.list()` rather than `system.information_schema.catalogs` over a SQL warehouse. It is the smallest possible OBO end-to-end test and avoids needing a warehouse handy. Phase 2 switches to information_schema once the schema/table tree needs real filtering and joins.

## Repo conventions

- Sync route handlers (`def`, not `async def`) when calling the synchronous Databricks SDK — FastAPI runs sync handlers in a threadpool so they don't block the event loop.
- Routes that mutate UC state must execute as the user. Service principal writes are not an MVP fallback — if a real OBO gap surfaces in Phase 1 testing, raise a `502` with a permission affordance and surface to Will before designing around it.
- No emojis in user-facing text. No exclamation marks. Commas instead of em-dashes.
- Don't add comments that re-explain the code. Comments only for non-obvious WHY.

## Useful references

- Plan and architecture: `docs/PLAN.md`
- Reference implementation (architecture pattern, auth.py, Lakebase pool): `~/git/brickstore`
- Fonterra wiki project root: Confluence page 6309314816
- Fonterra certification_status research: Confluence page 6250233864
