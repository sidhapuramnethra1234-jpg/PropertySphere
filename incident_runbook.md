# PropertySphere Incident Response & Disaster Recovery Runbook

## 1. Database Connection Failures
* **Symptom:** Backend returns 500 status on database queries.
* **Mitigation:** Verify PostgreSQL container health (`docker ps`). Check connection string in `.env`. Restart pool using connection retry logic.

## 2. Overlapping Lease Conflict Resolution
* **Symptom:** Error code 409 returned during lease activation.
* **Root Cause:** Attempting to assign an active lease to an already occupied unit.
* **Resolution:** Verify unit status via `/api/v1/units` and ensure previous lease is marked `EXPIRED` or `TERMINATED` before signing a new lease.

## 3. Geospatial Service Timeout
* **Symptom:** FastAPI analytics or search latency spikes.
* **Resolution:** Restart uvicorn worker on port 8000 and verify Haversine index calculations.