# ProvenPaper Hostinger Deploy (PM2 primary)

Docker/`compose.yaml` remain available as a secondary path. **PM2 is the primary production path.**

## Prerequisites

- Node.js 22+ on the VPS
- PM2 installed globally: `npm i -g pm2`
- Nginx with a dedicated server block (see `nginx.conf.example`)
- Port **3008** free on localhost
- Supabase migration applied: `supabase/migrations/20261020_001_initial.sql`
- Production `.env` / `.env.local` filled from `.env.example` (never commit secrets)

## Release zip (recommended)

Build on your workstation with `npm run release:vps` (or `build:vps` then
`pack:vps`). The packer writes **forward-slash** zip paths so Linux extract
works. Then upload `releases/provenpaper-vps-*.zip` to `/var/www/provenpaper/`.

Also upload `scripts/vps-unzip-setup.sh` next to the zip, then on the VPS:

```bash
cd /var/www/provenpaper
# first deploy only: create .env.local and fill secrets (Resend, Supabase, CRON_SECRET, …)
cp -n .env.example .env.local 2>/dev/null || true
nano .env.local

chmod +x vps-unzip-setup.sh
sudo bash vps-unzip-setup.sh
# or: sudo bash vps-unzip-setup.sh /var/www/provenpaper/provenpaper-vps-20261022-193538.zip
```

The script extracts the zip, preserves `.env.local`, writes `ecosystem.config.cjs`, starts PM2 on `127.0.0.1:3008`, and runs health checks.

## Build and start (from source on the VPS)

```bash
cd /var/www/provenpaper   # or your app path
git pull                  # or upload release
npm ci
cp .env.example .env.local
# edit .env.local with production values

npm run build:vps

mkdir -p .next/standalone/.next
cp -R .next/static .next/standalone/.next/static
cp -R public .next/standalone/public

# Prefer binding privately; Nginx terminates TLS
HOSTNAME=127.0.0.1 PORT=3008 NODE_ENV=production \
  pm2 start .next/standalone/server.js --name provenpaper

pm2 save
pm2 startup
```

On Windows build hosts, `npm run build:vps` uses `cross-env` so `DEPLOY_TARGET=standalone` works.

## Nginx

1. Copy `nginx.conf.example` to `/etc/nginx/sites-available/provenpaper`
2. Enable site symlink; `nginx -t` then reload
3. Certbot for `provenpaper.com` (+ www if used)
4. Keep unrelated sites and their blocks intact

## Health checks

```bash
curl -I http://127.0.0.1:3008/
curl -s http://127.0.0.1:3008/api/health/
```

## Notification worker

Every 1–5 minutes (cron or PM2):

```bash
curl -s -X POST http://127.0.0.1:3008/api/cron/notifications/ \
  -H "Authorization: Bearer $CRON_SECRET"
```

## Stripe webhook

Point Stripe to `https://provenpaper.com/api/webhooks/stripe/`  
Keep `STRIPE_LIVE_CHARGING=false` until rates/policies are approved. Signature verification and idempotency are implemented.

## Rollback

1. `pm2 stop provenpaper`
2. Restore previous release directory + `.env.local`
3. Re-run static/public copy into standalone if needed
4. `pm2 start provenpaper`
5. Restore Supabase from backup if a migration must be reversed (prefer forward-fix migrations)

## Do not

- Deploy static `out/` and claim booking works
- Expose port 3008 publicly
- Put service-role / Stripe / Resend secrets in `NEXT_PUBLIC_*`
- Enable indexing while placeholders remain
