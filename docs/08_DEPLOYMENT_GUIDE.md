# GymBegin Deployment Guide

This guide covers the procedures for deploying the GymBegin application to staging or production, rolling back changes in case of failure, and the expected backup and recovery processes.

## 1. Prerequisites

- A PostgreSQL (v15+) database instance.
- Node.js (v20+) and Go (v1.22+) installed on the build server.
- Environment variables configured (see `.env.example`).

## 2. Deployment Steps

### Backend
1. **Build:** Run `go build -o server ./cmd/server` in the `backend/` directory.
2. **Migrations:** Ensure the `DATABASE_URL` is set, and run goose migrations:
   ```bash
   cd backend/db/migrations
   goose postgres "$DATABASE_URL" up
   ```
3. **Start:** Run the compiled binary:
   ```bash
   ./server
   ```

### Frontend
1. **Dependencies:** Run `npm ci` in the `frontend/` directory.
2. **Build:** Run `npm run build` to generate the production SPA bundle in `frontend/dist`.
3. **Serve:** Serve the `frontend/dist` directory using a web server like Nginx, Apache, or a CDN (e.g. AWS CloudFront, Vercel, Netlify).
   - Ensure the server routes all undefined paths to `index.html` to support React Router history mode.

## 3. Rollback Steps

If a deployment causes critical failures:

1. **Revert Application Code:** Revert the Git commit or checkout the previous stable release tag, then rebuild and redeploy the backend binary and frontend static files.
2. **Database Rollback:** If the failure is due to a database migration, use Goose to roll back the migration.
   ```bash
   # Roll back the most recent migration
   goose postgres "$DATABASE_URL" down
   ```
   *Caution: Down migrations may result in data loss for newly added columns/tables.*

## 4. Backup and Recovery Expectations

- **Database Backups:** Use `pg_dump` to schedule daily logical backups, or configure your managed PostgreSQL provider (e.g. AWS RDS) to take daily automated snapshots and retain them for at least 7 days.
- **Recovery:** To restore a database from a SQL dump:
  ```bash
  psql "$DATABASE_URL" < backup_file.sql
  ```
- **Monitoring:** Utilize the `/healthz` and `/readyz` endpoints for liveness and readiness probes in your orchestrator (e.g. Kubernetes or Docker Swarm).
