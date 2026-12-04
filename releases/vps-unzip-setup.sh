#!/usr/bin/env bash
# ProvenPaper VPS: unzip release + PM2 setup
# Usage (on the server):
#   sudo bash /var/www/provenpaper/vps-unzip-setup.sh
#   sudo bash /var/www/provenpaper/vps-unzip-setup.sh /var/www/provenpaper/provenpaper-vps-20261022-193538.zip
#
# Expects the release zip (folder root: provenpaper/server.js) already on the VPS.

set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/provenpaper}"
APP_NAME="${APP_NAME:-provenpaper}"
PORT="${PORT:-3008}"
HOSTNAME_BIND="${HOSTNAME_BIND:-127.0.0.1}"
RELEASES_KEEP="${RELEASES_KEEP:-3}"

RED=$'\033[0;31m'
GREEN=$'\033[0;32m'
YELLOW=$'\033[1;33m'
CYAN=$'\033[0;36m'
NC=$'\033[0m'

step() { printf '%s==> %s%s\n' "$CYAN" "$*" "$NC"; }
ok()   { printf '%sOK:%s %s\n' "$GREEN" "$NC" "$*"; }
warn() { printf '%sWARN:%s %s\n' "$YELLOW" "$NC" "$*"; }
die()  { printf '%sERROR:%s %s\n' "$RED" "$NC" "$*" >&2; exit 1; }

need_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "Missing command: $1"
}

find_zip() {
  if [[ $# -ge 1 && -n "${1:-}" ]]; then
    [[ -f "$1" ]] || die "Zip not found: $1"
    printf '%s\n' "$1"
    return
  fi
  local latest
  latest="$(ls -1t "$APP_DIR"/provenpaper-vps-*.zip 2>/dev/null | head -n1 || true)"
  [[ -n "$latest" ]] || die "No provenpaper-vps-*.zip in $APP_DIR (pass path as arg)"
  printf '%s\n' "$latest"
}

step "Checking prerequisites"
need_cmd unzip
need_cmd node
need_cmd npm
need_cmd curl
if ! command -v pm2 >/dev/null 2>&1; then
  warn "pm2 not found — installing globally"
  npm i -g pm2
fi
NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [[ "$NODE_MAJOR" -lt 22 ]]; then
  warn "Node $NODE_MAJOR detected; Node 22+ recommended"
fi
ok "node $(node -v), pm2 $(pm2 -v)"

ZIP_PATH="$(find_zip "${1:-}")"
step "Using zip: $ZIP_PATH"
mkdir -p "$APP_DIR"
cd "$APP_DIR"

STAMP="$(date +%Y%m%d-%H%M%S)"
STAGE="$APP_DIR/.release-stage-$STAMP"
BACKUP_ENV="$APP_DIR/.env.local.bak-$STAMP"
RELEASE_ARCHIVE_DIR="$APP_DIR/releases"
mkdir -p "$RELEASE_ARCHIVE_DIR"

# Preserve secrets across replace
if [[ -f "$APP_DIR/.env.local" ]]; then
  step "Backing up existing .env.local"
  cp -a "$APP_DIR/.env.local" "$BACKUP_ENV"
  ok "Saved $BACKUP_ENV"
fi

step "Extracting to stage"
rm -rf "$STAGE"
mkdir -p "$STAGE"

# Prefer Python: normalizes Windows backslash zip entries to real directories.
# Plain `unzip` often exits 1 on those zips (set -e would abort the script).
extract_zip() {
  local zip="$1" dest="$2"
  if command -v python3 >/dev/null 2>&1; then
    python3 - "$zip" "$dest" <<'PY'
import os, sys, zipfile
zip_path, dest = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(zip_path) as zf:
    for info in zf.infolist():
        name = info.filename.replace("\\", "/").lstrip("/")
        if not name or name.endswith("/"):
            continue
        if ".." in name.split("/"):
            raise SystemExit(f"Refusing unsafe zip path: {info.filename!r}")
        out = os.path.join(dest, name)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with zf.open(info) as src, open(out, "wb") as dst:
            dst.write(src.read())
print("python-extract-ok")
PY
    return 0
  fi
  set +e
  unzip -q -o "$zip" -d "$dest"
  local rc=$?
  set -e
  # unzip: 0=ok, 1=warning (e.g. backslash separators)
  if [[ "$rc" -gt 1 ]]; then
    return "$rc"
  fi
  return 0
}

extract_zip "$ZIP_PATH" "$STAGE" || die "Failed to extract $ZIP_PATH"

# Zip layout: provenpaper/server.js  OR  server.js at stage root
SRC=""
if [[ -f "$STAGE/provenpaper/server.js" ]]; then
  SRC="$STAGE/provenpaper"
elif [[ -f "$STAGE/server.js" ]]; then
  SRC="$STAGE"
else
  # Last resort: flatten accidental backslash filenames from older Windows zips
  if find "$STAGE" -maxdepth 1 -name '*\\\\*' -print -quit 2>/dev/null | grep -q .; then
    warn "Detected literal backslash paths; attempting repair"
    (
      cd "$STAGE"
      find . -type f -name '*\\*' -print0 2>/dev/null | while IFS= read -r -d '' f; do
        fixed="${f//\\//}"
        mkdir -p "$(dirname "$fixed")"
        mv -f "$f" "$fixed"
      done
    ) || true
  fi
  if [[ -f "$STAGE/provenpaper/server.js" ]]; then
    SRC="$STAGE/provenpaper"
  elif [[ -f "$STAGE/server.js" ]]; then
    SRC="$STAGE"
  else
    die "Could not find server.js inside zip (expected provenpaper/server.js). Re-upload a forward-slash zip or ensure python3 is installed."
  fi
fi
ok "Release root: $SRC"

step "Snapshot current tree (excluding secrets/stage/zips)"
PREV="$RELEASE_ARCHIVE_DIR/prev-$STAMP"
mkdir -p "$PREV"
# Keep a light previous copy of runtime files if present
if [[ -f "$APP_DIR/server.js" ]]; then
  rsync -a \
    --exclude 'releases/' \
    --exclude '.release-stage-*/' \
    --exclude 'provenpaper-vps-*.zip' \
    --exclude 'vps-unzip-setup.sh' \
    --exclude '.env.local' \
    --exclude '.env.local.bak-*' \
    "$APP_DIR/" "$PREV/" || true
  ok "Previous runtime snapshot: $PREV"
fi

step "Syncing new release into $APP_DIR"
# Prefer rsync; fall back to cp
if command -v rsync >/dev/null 2>&1; then
  rsync -a --delete \
    --exclude 'releases/' \
    --exclude '.release-stage-*/' \
    --exclude 'provenpaper-vps-*.zip' \
    --exclude 'vps-unzip-setup.sh' \
    --exclude '.env.local' \
    --exclude '.env.local.bak-*' \
    "$SRC/" "$APP_DIR/"
else
  # cp fallback without --delete of extras
  shopt -s dotglob
  for item in "$SRC"/*; do
    base="$(basename "$item")"
    case "$base" in
      releases|provenpaper-vps-*.zip|vps-unzip-setup.sh|.env.local) continue ;;
    esac
    rm -rf "$APP_DIR/$base"
    cp -a "$item" "$APP_DIR/"
  done
  shopt -u dotglob
fi

# Restore / create env
if [[ -f "$BACKUP_ENV" ]]; then
  cp -a "$BACKUP_ENV" "$APP_DIR/.env.local"
  ok "Restored .env.local from backup"
elif [[ ! -f "$APP_DIR/.env.local" ]]; then
  if [[ -f "$APP_DIR/.env.example" ]]; then
    cp "$APP_DIR/.env.example" "$APP_DIR/.env.local"
    warn "Created .env.local from .env.example — EDIT SECRETS before going live"
  else
    die "No .env.local and no .env.example — create $APP_DIR/.env.local"
  fi
fi

# Quick env sanity (do not print secrets)
missing=0
for key in NEXT_PUBLIC_SUPABASE_URL SUPABASE_SERVICE_ROLE_KEY RESEND_API_KEY CRON_SECRET ACCESS_TOKEN_SECRET; do
  val="$(grep -E "^${key}=" "$APP_DIR/.env.local" 2>/dev/null | head -n1 | cut -d= -f2- || true)"
  if [[ -z "${val// }" ]]; then
    warn "$key is empty in .env.local"
    missing=1
  fi
done
if [[ "$missing" -eq 1 ]]; then
  warn "Fill empty secrets in $APP_DIR/.env.local then re-run: pm2 restart $APP_NAME"
fi

[[ -f "$APP_DIR/server.js" ]] || die "server.js missing after sync"
[[ -d "$APP_DIR/.next/static" ]] || warn ".next/static missing — assets may 404"
[[ -d "$APP_DIR/public" ]] || warn "public/ missing"

step "Writing PM2 ecosystem (inject .env.local safely via Node)"
cd "$APP_DIR"
export APP_DIR APP_NAME HOSTNAME_BIND PORT
node <<'NODE'
const fs = require("fs");
const path = require("path");
const appDir = process.env.APP_DIR || "/var/www/provenpaper";
const appName = process.env.APP_NAME || "provenpaper";
const host = process.env.HOSTNAME_BIND || "127.0.0.1";
const port = process.env.PORT || "3008";
const envPath = path.join(appDir, ".env.local");
const env = {
  NODE_ENV: "production",
  HOSTNAME: host,
  PORT: String(port),
};
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i <= 0) continue;
    const k = t.slice(0, i).trim();
    let v = t.slice(i + 1);
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(k)) env[k] = v;
  }
}
const out = `module.exports = {
  apps: [{
    name: ${JSON.stringify(appName)},
    script: "./server.js",
    cwd: ${JSON.stringify(appDir)},
    instances: 1,
    exec_mode: "fork",
    max_memory_restart: "512M",
    env: ${JSON.stringify(env, null, 6).replace(/\n/g, "\n    ")},
  }],
};
`;
fs.writeFileSync(path.join(appDir, "ecosystem.config.cjs"), out);
console.log("wrote ecosystem.config.cjs keys=" + Object.keys(env).length);
NODE
ok "ecosystem.config.cjs written"

step "Starting PM2 ($APP_NAME) on ${HOSTNAME_BIND}:${PORT}"
if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
  pm2 delete "$APP_NAME" >/dev/null 2>&1 || true
fi

pm2 start "$APP_DIR/ecosystem.config.cjs" || die "pm2 start failed"
pm2 save
ok "PM2 process $APP_NAME saved"

step "Health checks"
sleep 2
if curl -fsS "http://${HOSTNAME_BIND}:${PORT}/api/health/" >/tmp/pp-health.json; then
  ok "health: $(cat /tmp/pp-health.json)"
else
  warn "Health check failed — run: pm2 logs $APP_NAME --lines 80"
fi
curl -fsSI "http://${HOSTNAME_BIND}:${PORT}/" >/dev/null && ok "GET / OK" || warn "GET / failed"

step "Notification cron (optional)"
EXISTING="$(crontab -l 2>/dev/null || true)"
if echo "$EXISTING" | grep -q '/api/cron/notifications/'; then
  ok "Cron already mentions /api/cron/notifications/"
else
  warn "Add via crontab -e (paste CRON_SECRET from .env.local):"
  printf '  */2 * * * * curl -fsS -X POST http://127.0.0.1:%s/api/cron/notifications/ -H "Authorization: Bearer YOUR_CRON_SECRET" >/dev/null 2>&1\n' "$PORT"
fi

step "Cleanup stage + old snapshots"
rm -rf "$STAGE"
# Keep only newest RELEASES_KEEP prev-* folders
ls -1dt "$RELEASE_ARCHIVE_DIR"/prev-* 2>/dev/null | tail -n +"$((RELEASES_KEEP + 1))" | xargs -r rm -rf || true

ok "Deploy complete"
printf '\nNext steps:\n'
printf '  1. Confirm Nginx proxies to 127.0.0.1:%s (see nginx.conf.example)\n' "$PORT"
printf '  2. Edit secrets if warned: nano %s/.env.local && pm2 restart %s --update-env\n' "$APP_DIR" "$APP_NAME"
printf '  3. Logs: pm2 logs %s\n' "$APP_NAME"
printf '  4. Public health: curl -s https://provenpaper.com/api/health/\n'
