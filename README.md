# UC Metadata Editor

A reusable Databricks App template for editing Unity Catalog object metadata — table comments, column descriptions, tags, and certification status — with full audit, on-behalf-of-user permissions, and a diff/apply review flow.

**Status:** Planning. First customer deployment target: Fonterra FDP (Azure, Australia East).

## Why

Genie answer quality, certified-asset reporting, and lakehouse discoverability are all gated by Unity Catalog metadata coverage — column descriptions, tags, certification status. The default Catalog Explorer UI handles single-object edits but is poor for the bulk curation workflows data stewards actually run. This app fills that gap with a real bulk-edit grid, a pending-changes review screen, and a queryable audit log, while keeping every write inside UC governance via on-behalf-of-user execution.

## What it does

- Browse Unity Catalog as catalog → schema → table → column, filtered by certification status, owner, and name.
- Edit table comments, table tags, certification status.
- Edit column descriptions and column tags, single-row or bulk across selected columns.
- Review every pending change as a diff before applying.
- Apply atomically per object via `ALTER TABLE` statements over a serverless SQL warehouse, executed as the signed-in user.
- Persist every change attempt (success or failure, before/after) to a Lakebase audit log.
- Display read-only when the user lacks `MODIFY` on the target.

Out of scope (MVP): UC permissions/grants, data quality rules, Genie space configuration.

## Architecture

```
Browser (React + TS)
  │  HTTPS, Databricks SSO
  ▼
Databricks App (FastAPI, serverless Apps compute)
  │  X-Forwarded-Access-Token (OBO)         │  Service principal OAuth
  ▼                                         ▼
Unity Catalog                              Lakebase (Autoscaling Postgres)
  │  via Statement Execution API on         │  audit_log
  │  serverless SQL warehouse +              │  change_session
  │  WorkspaceClient SDK                    │  change_item
```

Stack: React + TypeScript + Vite + Tailwind frontend; FastAPI backend; Databricks Apps (serverless); serverless SQL warehouse for both `information_schema` reads and DDL writes; Lakebase Autoscaling for audit and change-session storage.

## Repo layout

```
app.yaml             Databricks Apps manifest (resources, env, command)
databricks.yml       DAB for Lakebase + warehouse references
backend/             FastAPI server, OBO auth, UC client, Lakebase pool
frontend/            React + Vite + Tailwind UI
scripts/             Lakebase bootstrap, dev seed
tests/               backend + frontend
docs/                ARCHITECTURE.md, DEPLOY.md, API.md
```

## Deploying

A new customer needs three values:

- A serverless SQL warehouse id (resolved through `app.yaml` resources).
- A Lakebase Autoscaling instance reachable from the workspace.
- An optional `ALLOWED_CATALOGS` env var to scope the visible tree (UC ACLs do the real enforcement).

Full deployment runbook: `docs/DEPLOY.md` (built in Phase 6).

## License

Apache 2.0. See `LICENSE`.

## Status

Planning, May 2026. Phased build plan tracked in the project's Confluence page under the Fonterra wiki, Section 02 — Projects and Use Cases.
