# Project-DC
"One brain making decisions, many hands doing the work."

This repository contains a beginner-friendly MVP of **Central dashboard + decentralized execution**. The system includes:
- **Web dashboard (Next.js)**: Login, jobs list, create job form.
- **API (Node + Express)**: `POST /jobs`, `GET /jobs`, `GET /jobs/:id`.
- **Orchestrator**: API stores jobs in Postgres and pushes job IDs to Redis.
- **Worker**: Consumes the Redis queue, waits 5–10 seconds, and updates job status with retry + DLQ.

## One-command start
```bash
docker compose up --build
```

## Open the app
After containers start, open:
```
http://localhost:3000
```

## API endpoints
- `POST http://localhost:8000/jobs`
- `GET  http://localhost:8000/jobs`
- `GET  http://localhost:8000/jobs/:id`

## How it works (simple overview)
1. The web app calls the API to create a job.
2. The API inserts a row into Postgres and enqueues the job ID into Redis.
3. The worker pulls jobs from Redis, simulates work, and updates status:
   - `queued → running → done`
   - If it fails, it retries up to 3 times.
   - After 3 failures, it moves the job to a dead-letter queue in Redis (`jobs:dead`).
