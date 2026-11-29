# Targets for Flipside. Scripts load .env themselves.
.PHONY: up down seed demo test

up:
	docker compose up -d
	@until curl -fsS http://localhost:8000/health/liveness/ >/dev/null 2>&1; do sleep 2; done; echo "Flagsmith healthy at http://localhost:8000"

down:
	docker compose down

seed:
	./demo/seed.sh

demo:
	./skills/flipside/scripts/preview.sh new-checkout Development on

test:
	./scripts/test.sh
