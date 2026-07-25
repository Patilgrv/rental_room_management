# Manual Verification Guide

Use this guide when checking the app by hand.

## Backend Tests

From the repo root:

```powershell
.\.venv\Scripts\python.exe -m pytest backend\tests
.\.venv\Scripts\ruff.exe check backend\app backend\tests
```

Expected result at this checkpoint:

```text
13 passed
All checks passed!
```

## Frontend Development Server

From `frontend/`:

```powershell
npm run dev
```

Open:

```text
http://localhost:3000
```

Use `npm start` only after running `npm run build`.

## Backend Runtime With Docker

Docker was not available in the earlier agent environment, but when Docker Desktop is available locally:

```powershell
Copy-Item .env.example .env
docker compose up --build
```

Useful checks:

```text
http://localhost:8000/health
http://localhost:8000/api/v1/health
```

## Migrations And Seed Data

After containers are running:

```powershell
docker compose run --rm backend alembic upgrade head
docker compose run --rm backend python -m app.db.seed
```

The seed command creates:

- One owner user.
- One property.
- Three rooms.

Credentials come from `.env`.
