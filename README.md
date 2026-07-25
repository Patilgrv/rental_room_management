# Rental Room Management

Learning-focused implementation of a rental room management and invoicing application.

The first target was **M0 Foundation** from the implementation plan:

- FastAPI backend skeleton
- Next.js frontend skeleton
- PostgreSQL through Docker Compose
- Alembic migration setup
- Health checks and developer commands

## Architecture

This repo is a modular monolith split into independently deployable frontend and backend projects.

```text
frontend/  Next.js + TypeScript + Tailwind CSS
backend/   FastAPI + SQLAlchemy 2.0 + Alembic
database/  PostgreSQL, started by Docker Compose
storage/   Private local file storage mounted only into the backend
```

The important learning idea: React should handle user interaction, FastAPI should own business workflows, and SQLAlchemy repositories/services will keep persistence separate from rules like invoice calculation.

## Local Setup

Copy environment values:

```powershell
Copy-Item .env.example .env
```

Start everything with Docker:

```powershell
docker compose up --build
```

Useful URLs:

- Frontend: http://localhost:3000
- Backend health: http://localhost:8000/health
- API health: http://localhost:8000/api/v1/health

## Developer Commands

The Makefile is included for Unix-like shells. On Windows PowerShell, run the commands inside each target directly if `make` is not installed.

```bash
make up
make down
make migrate
make test
make lint
```

## Current Milestone

M0 is intentionally small. It proves the project can boot, read configuration, connect to PostgreSQL, and expose a stable API surface before adding authentication, rooms, tenants, invoices, OCR, or PDFs.

M1 has started with owner authentication scaffolding, properties, rooms, people, tenancies, and occupants. M2 has started with manual meter readings and invoice preview calculation.

### Backend Pattern Used In M1

For every major business area, keep these layers separate:

- `models/`: database tables and relationships.
- `schemas/`: request and response shapes for the API.
- `repositories/`: SQLAlchemy queries.
- `services/`: business rules and use cases.
- `api/v1/routes/`: HTTP endpoints and dependency injection.

Rooms, people, and tenancies already follow this pattern. That makes the next entities easier to add because meter readings, invoices, and payments can reuse the same structure.

### M1 API Flow

After logging in, the owner can use these endpoints:

- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `GET/POST /api/v1/properties`
- `GET/POST/PATCH /api/v1/rooms`
- `GET/POST/PATCH /api/v1/people`
- `GET/POST/PATCH /api/v1/tenancies`
- `POST /api/v1/tenancies/{tenancy_id}/end`
- `GET/POST/PATCH /api/v1/tenancies/{tenancy_id}/occupants`

The first important business rule is in `TenancyService`: one room cannot have two active tenancies at the same time.

### M2 Billing Flow

Manual billing begins with confirmed meter readings:

- `POST /api/v1/meter-readings/manual`
- `GET /api/v1/meter-readings/{reading_id}`
- `GET /api/v1/meter-readings/rooms/{room_id}`
- `POST /api/v1/invoices/preview`

The learning pattern in M2 is:

- `MeterReadingService` validates the room, tenancy, previous reading, and current reading.
- `InvoiceService` loads the confirmed reading and tenancy snapshot values.
- `InvoiceCalculator` performs deterministic `Decimal` arithmetic.

Previous balance is currently `0.00`. It will become real in the payments/balances milestone after issued invoices and payments exist.

### Seed Data

After migrations, create one owner, one property, and three rooms:

```bash
make seed
```

Default local credentials come from `.env`:

```text
OWNER_EMAIL=owner@example.com
OWNER_PASSWORD=change-me-owner-password
```

Change those values before using the app for real data.
