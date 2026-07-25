.PHONY: up down migrate revision test lint seed

up:
	docker compose up --build

down:
	docker compose down

migrate:
	docker compose run --rm backend alembic upgrade head

revision:
	docker compose run --rm backend alembic revision --autogenerate -m "$(m)"

test:
	docker compose run --rm backend pytest
	docker compose run --rm frontend npm test

lint:
	docker compose run --rm backend ruff check app tests
	docker compose run --rm frontend npm run lint

seed:
	docker compose run --rm backend python -m app.db.seed
