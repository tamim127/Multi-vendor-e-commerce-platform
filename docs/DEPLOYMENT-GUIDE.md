# Deployment guide

## What runs

| Piece | Where |
|---|---|
| `db` | PostgreSQL 18, data in the `pgdata` volume |
| `migrate` | One-off job (Dockerfile target `tools`), runs before the app starts |
| `app` | Next.js standalone server (target `runner`), not published to the host |
| `proxy` | nginx load balancer (`deploy/nginx.conf`) |

```bash
cat > .env <<'END'
POSTGRES_PASSWORD=<long random value, letters and digits>
NEXT_PUBLIC_APP_URL=https://shop.example.com
END
docker compose up -d --build --wait
docker compose run --rm -it migrate node scripts/create-admin.mjs --email you@example.com
```

Scale with `docker compose up -d --scale app=3`. There is no default admin password.

The sample catalog is for demos only: `docker compose run --rm migrate pnpm catalog:import`.

## Before real users

1. **TLS.** The nginx example listens on plain HTTP. Terminate TLS there or in front of it, and build with an `https://` `NEXT_PUBLIC_APP_URL` (it is baked into the build and turns on secure cookies). If another proxy sits in front of nginx, `$remote_addr` is that proxy: configure nginx `real_ip` for it.
2. **Email.** Set `RESEND_API_KEY` and `EMAIL_FROM`. Without them no verification or reset email is sent.
3. **Payments.** There is no real provider. In production the test provider is refused, so orders stay unpaid and are cancelled after `RESERVATION_TTL_MINUTES`. A provider has to be integrated before selling.
4. **Backups.** Nothing backs up the `pgdata` volume. See `DATABASE-BACKUP-RECOVERY.md`.
5. **Monitoring.** Logs go to stdout as JSON. There is no error tracker or metrics.

## Proxy and rate limits

Set `TRUSTED_PROXY=true` only when the app port is reachable through the proxy alone, and make the proxy overwrite `X-Forwarded-For`. Without it, per-IP limits become one shared ceiling. Variables are listed in `.env.example` and `api/BACKEND-PLATFORM.md`.

## Health

| Path | Use |
|---|---|
| `/api/health` | liveness |
| `/api/ready` | load balancer readiness: 503 when the database is down or migrations are pending |

## Releases and rollback

Migrations run before new instances start, so keep them backward compatible with the previous release. To roll back, deploy the previous commit; each migration has a `.down.sql` for a manual schema rollback (back up first).

## CI deploy

Run the CI workflow manually with `deploy` ticked. It copies the commit over SSH and runs `docker compose up` on the server. It does nothing unless all of `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS` and `DEPLOY_PATH` are set. The server keeps its own `.env` in `DEPLOY_PATH`. Add required reviewers to the `production` environment in GitHub.

## Without Docker

`pnpm install --frozen-lockfile && pnpm build && pnpm db:migrate up && pnpm start`, behind a reverse proxy, with the same variables.
