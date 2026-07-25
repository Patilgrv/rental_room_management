# ADR 0001: FastAPI Modular Monolith

## Status

Accepted

## Context

The application needs normal CRUD workflows, invoice calculation, private file handling, OCR, PDF generation, and scheduled reminders. A single developer needs to learn and build the product incrementally.

## Decision

Use a modular monolith:

- One FastAPI application.
- One PostgreSQL database.
- Separate modules for API routes, services, repositories, domain rules, OCR, PDF, storage, and jobs.
- A separate Next.js frontend in the same repository.

## Rationale

FastAPI keeps the Python OCR/PDF toolchain close to the business workflows. A modular monolith avoids the deployment and debugging overhead of microservices while still teaching clean boundaries.

## Consequences

Business rules must stay out of React components and SQLAlchemy models. Routes should call services, services should coordinate repositories and domain policies, and migrations should describe durable database changes.
