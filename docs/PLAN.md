# UC Metadata Editor — Implementation Plan

Authored 2026-05-05 by Will Scalioni (Databricks SA). First customer: Fonterra (FDP / ITLT). Status: planning.

## Scope

### MVP

1. Browse — catalog → schema → table → column tree, filtered by certification status, owner, and name.
2. View — table metadata panel (comment, tags, owner, certification, columns table with descriptions and tags).
3. Edit (table-level) — comment, tags (add/remove key=value), certification_status tag.
4. Edit (column-level) — column description (single + bulk), column tags.
5. Permissions — edits run on-behalf-of the signed-in user (OBO). Read-only for users without MODIFY.
6. Audit — every change persisted to Lakebase: who, when, before/after, target object, status.
7. Apply/diff workflow — diff of pending changes before apply, atomic per object.

### Stretch (designed, deferred)

- AI suggestions for descriptions via `ai_query` against a foundation model endpoint, one-click accept.
- Bulk import/export via CSV for column descriptions.
- Approval workflow (request → approver applies) using a Lakebase queue.
- Schema/catalog-level edits.

### Out of scope

- Editing UC permissions/grants.
- Editing data quality rules.
- Genie space CRUD.

## Architecture

### Stack

- Frontend: React + TypeScript + Vite + Tailwind. TanStack Table for the editable column grid.
- Backend: FastAPI (Python). Cloned in spirit from `brickstore` (auth, Lakebase pool, OBO).
- Compute: Databricks Apps (serverless) for the API server. Serverless SQL warehouse for `information_schema` reads and DDL writes. Lakebase Autoscaling for audit and change-session storage.
- Auth: SSO into the App; OBO via `X-Forwarded-Access-Token` end-to-end. UC ACLs enforce on every read and every write.

### Data flow — typical edit

1. User opens the app. Browser → SSO → frontend loads `/api/browse/catalogs` (OBO).
2. User navigates to a schema → `/api/browse/tree?catalog=&schema=`.
3. User opens a table → `/api/tables/{full_name}` issues `SELECT ... FROM system.information_schema.{tables,columns,tags}` via Statement Execution API with the user token.
4. User edits column descriptions in the grid; frontend POSTs each change to `/api/sessions/{id}/items`. Backend writes pending rows to `change_item` in Lakebase.
5. Review screen → `GET /api/sessions/{id}/diff` returns server-computed diff.
6. Apply → `POST /api/sessions/{id}/apply` emits one `ALTER TABLE ... ALTER COLUMN ... COMMENT/SET TAGS` per change via Statement Execution API (OBO). Per-statement results recorded in `audit_log`.
7. Frontend shows per-change result and refreshes the table view from UC.

### Lakebase data model

```sql
CREATE TABLE audit_log (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ts              TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_email      TEXT NOT NULL,
  user_id         TEXT NOT NULL,
  workspace_host  TEXT NOT NULL,
  object_type     TEXT NOT NULL CHECK (object_type IN ('table','column','tag')),
  object_full_name TEXT NOT NULL,
  field           TEXT NOT NULL,
  before_value    TEXT,
  after_value     TEXT,
  sql_executed    TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('applied','failed','rolled_back')),
  error_message   TEXT,
  session_id      UUID REFERENCES change_session(id),
  acting_principal TEXT NOT NULL
);
CREATE INDEX audit_log_ts_idx     ON audit_log (ts DESC);
CREATE INDEX audit_log_user_idx   ON audit_log (user_email, ts DESC);
CREATE INDEX audit_log_object_idx ON audit_log (object_full_name, ts DESC);

CREATE TABLE change_session (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_email      TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  applied_at      TIMESTAMPTZ,
  status          TEXT NOT NULL CHECK (status IN ('open','applying','applied','discarded'))
);

CREATE TABLE change_item (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID NOT NULL REFERENCES change_session(id) ON DELETE CASCADE,
  object_type     TEXT NOT NULL,
  object_full_name TEXT NOT NULL,
  field           TEXT NOT NULL,
  before_value    TEXT,
  after_value     TEXT,
  status          TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','applied','failed','discarded'))
);
```

## Phased build

### Phase 1 — Skeleton and OBO read path (~2 days, S)
Repo skeleton, `app.yaml`, `auth.py`, `config.py`, UC client factory, SQL client, `GET /api/browse/catalogs`, minimal React shell. Deploy to Field Eng sandbox. Validation: two users see two different catalog lists matching their UC access.

### Phase 2 — Browse tree + read-only table view (~3 days, M)
`GET /api/browse/tree`, `GET /api/tables/{full_name}`, Browse and TableView pages, filters, loading/error/empty states. Validation: every visible field matches Catalog Explorer.

### Phase 3 — Lakebase, audit, change-session model (~3 days, M)
DAB provisions Lakebase. `bootstrap_lakebase.py`, async pool with OAuth refresh, `audit.py` service, `GET /api/audit`. Validation: write/read audit row, pool reconnects after idle.

### Phase 4 — Table-level edits, diff/apply, audit (~3 days, M)
Session APIs (create, add items, diff, apply), `ChangesReview.tsx`, atomic per-object SQL emission, audit on every attempt. Validation: change comment + add `certified=true` tag, verify in `information_schema`, verify two audit rows.

### Phase 5 — Column-level edits, single + bulk (~3 days, M)
Editable grid in `TableView.tsx`, `BulkEdit.tsx` apply-to-selection, per-column SQL. Per-statement success/failure surfaced. Validation: 20 column edits across 3 tables, full audit trail, mid-flight permission revoke surfaces cleanly without rolling back the rest.

### Phase 6 — Permission gating, polish, FDP pilot deploy (~2 days, S/M)
Read-only mode without MODIFY, audit log page, `DEPLOY.md`, deploy to FDP sandbox scoped to one catalog. Validation: pilot user without MODIFY sees disabled editors; user with MODIFY edits cleanly; runbook executes end-to-end on a fresh sandbox in <30 min.

### Phase 7 — Stretch design only, no build (~1 day, S)
Design notes for AI suggestions, CSV roundtrip, approval queue in `docs/ARCHITECTURE.md`. No code.

## Open questions before build

1. OBO coverage on UC tag mutations on Azure AU East — verify in Phase 1 against a Fonterra sandbox.
2. Column-level tag SQL syntax on Fonterra's serverless warehouse DBR runtime — verify exact wording.
3. Is `certification_status` a UC tag or a separate property? Read the Fonterra research page (Confluence 6250233864) and confirm the write surface.
4. Lakebase availability in Azure Australia East — confirm region for FDP deployment.
5. Pilot catalog scope — pick with FDP Genie steward.
6. Pilot users — FDP Genie steward + 1–2 finance-side data stewards. Confirm.
7. Mainland divestment data boundary — scope away in pilot.
8. App SP grant on Lakebase — confirm `CAN_CONNECT_AND_CREATE` granted via `app.yaml` resources.
9. Acting-on-behalf-of audit row policy if any OBO gap forces SP fallback — recommendation: hard-fail in MVP, design SP fallback only if a real gap is found.

## First Fonterra deployment

- Workspace: Fonterra Sandbox first; production FDP only after pilot signoff.
- Scope: one Genie-served catalog (`ALLOWED_CATALOGS` env). UC ACLs enforce on top.
- Pilot users: 3–5, including the FDP Genie steward and a finance-side data steward.
- Success metrics:
  - Description coverage uplift across the pilot catalog (target: +30 percentage points).
  - Audit volume in the pilot window (target: >200 edits).
  - Genie answer quality lift on the existing Fonterra eval set (Strategic Project Analysis 16-q, Financial Actuals 24-q).
  - Median time-to-edit for a column description (target: <30s).
- Handover: forked into Fonterra's GitHub or `databricks-field-eng/fonterra-uc-metadata-editor` pinned at end of pilot. Will remains template upstream maintainer.
