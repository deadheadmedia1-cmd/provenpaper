#!/usr/bin/env bash
# Fix "Mailing list is not configured yet" / supabaseConfigured:false
# by injecting /var/www/provenpaper/.env.local into PM2 and restarting.
#
# Usage on VPS:
#   nano /var/www/provenpaper/.env.local   # must include Supabase + Resend + secrets
#   bash /var/www/provenpaper/vps-wire-env-pm2.sh

set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/provenpaper}"
APP_NAME="${APP_NAME:-provenpaper}"
HOSTNAME_BIND="${HOSTNAME_BIND:-127.0.0.1}"
PORT="${PORT:-3008}"

cd "$APP_DIR"
[[ -f .env.local ]] || { echo "ERROR: $APP_DIR/.env.local missing"; exit 1; }

missing=0
for key in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY SUPABASE_SERVICE_ROLE_KEY RESEND_API_KEY CRON_SECRET ACCESS_TOKEN_SECRET; do
  val="$(grep -E "^${key}=" .env.local | head -n1 | cut -d= -f2- || true)"
  if [[ -z "${val// }" ]]; then
    echo "WARN: $key is empty"
    missing=1
  else
    echo "OK: $key is set"
  fi
done
if [[ "$missing" -eq 1 ]]; then
  echo "Fill empty keys in .env.local then re-run."
  exit 1
fi

export APP_DIR APP_NAME HOSTNAME_BIND PORT
node <<'NODE'
const fs = require("fs");
const path = require("path");
const appDir = process.env.APP_DIR;
const appName = process.env.APP_NAME;
const host = process.env.HOSTNAME_BIND;
const port = process.env.PORT;
const env = { NODE_ENV: "production", HOSTNAME: host, PORT: String(port) };
for (const line of fs.readFileSync(path.join(appDir, ".env.local"), "utf8").split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith("#")) continue;
  const i = t.indexOf("=");
  if (i <= 0) continue;
  const k = t.slice(0, i).trim();
  let v = t.slice(i + 1);
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(k)) env[k] = v;
}
fs.writeFileSync(
  path.join(appDir, "ecosystem.config.cjs"),
  `module.exports = { apps: [{ name: ${JSON.stringify(appName)}, script: "./server.js", cwd: ${JSON.stringify(appDir)}, instances: 1, exec_mode: "fork", max_memory_restart: "512M", env: ${JSON.stringify(env, null, 2)} }] };\n`,
);
console.log("ecosystem keys:", Object.keys(env).length);
NODE

command -v pm2 >/dev/null || npm i -g pm2
pm2 delete "$APP_NAME" >/dev/null 2>&1 || true
pm2 start "$APP_DIR/ecosystem.config.cjs"
pm2 save

sleep 2
echo "--- local health ---"
curl -s "http://127.0.0.1:${PORT}/api/health/" || true
echo
echo "--- public health ---"
curl -s "https://provenpaper.com/api/health/" || true
echo
echo "Expect supabaseConfigured:true — then retry the mailing list form."
