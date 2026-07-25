# Checkpoint 0001: Foundation To Invoice Preview

This checkpoint captures what has been built so far and why it was built in this order.

## What Exists

- Monorepo structure with separate `frontend/` and `backend/` projects.
- Docker Compose skeleton for frontend, backend, PostgreSQL, and private storage.
- FastAPI backend with health routes and API versioning under `/api/v1`.
- SQLAlchemy 2.0 models and Alembic migrations through manual meter readings.
- Owner auth scaffolding with password hashing and bearer-token login.
- Master data APIs for properties, rooms, people, tenancies, and occupants.
- Manual meter reading API.
- Invoice preview API using deterministic `Decimal` calculation.
- Focused backend tests for service rules and invoice math.

## Why Backend First

The core risk in this app is not visual layout. The core risk is billing correctness:

- A room must not have overlapping active tenancies.
- A meter reading must not go below the previous confirmed reading.
- Invoice math must use `Decimal`, not floating-point numbers.
- Preview and future invoice creation must use the same calculator.

Once these contracts are stable, the frontend can safely become a thin workflow layer over the API.

## Layering Pattern

Each backend feature follows this shape:

```text
route -> schema -> service -> repository -> model
```

- Routes handle HTTP details and dependency injection.
- Schemas define API input/output.
- Services enforce workflow and business rules.
- Repositories isolate SQLAlchemy queries.
- Models describe database persistence.

This separation is intentionally repeated so the next features feel familiar instead of improvised.

## Current Limitation

Invoice preview still uses `previous_balance = 0.00`. Real carried balance requires issued invoices and payments, which should be the next backend learning slice.
