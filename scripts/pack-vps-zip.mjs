#!/usr/bin/env node
/**
 * Pack .next/standalone into releases/provenpaper-vps-<stamp>.zip
 * Uses forward-slash zip paths so Linux unzip/python extract cleanly.
 */
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeSync,
  closeSync,
} from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync, crc32 } from "node:zlib";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const standalone = join(root, ".next", "standalone");
const releases = join(root, "releases");

function die(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-` +
    `${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
  );
}

function ensureStandaloneAssets() {
  if (!existsSync(join(standalone, "server.js"))) {
    die("Missing .next/standalone/server.js — run: npm run build:vps");
  }
  mkdirSync(join(standalone, ".next"), { recursive: true });
  const staticSrc = join(root, ".next", "static");
  const staticDest = join(standalone, ".next", "static");
  if (!existsSync(staticSrc)) die("Missing .next/static");
  rmSync(staticDest, { recursive: true, force: true });
  cpSync(staticSrc, staticDest, { recursive: true });

  const publicSrc = join(root, "public");
  const publicDest = join(standalone, "public");
  if (existsSync(publicSrc)) {
    rmSync(publicDest, { recursive: true, force: true });
    cpSync(publicSrc, publicDest, { recursive: true });
  }

  const extras = [
    [".env.example", ".env.example"],
    ["nginx.conf.example", "nginx.conf.example"],
    ["docs/deploy-pm2.md", "DEPLOY-PM2.md"],
    ["scripts/vps-unzip-setup.sh", "vps-unzip-setup.sh"],
    ["scripts/vps-wire-env-pm2.sh", "vps-wire-env-pm2.sh"],
  ];
  for (const [from, to] of extras) {
    const src = join(root, ...from.split("/"));
    if (existsSync(src)) copyFileSync(src, join(standalone, to));
  }
}

function walkFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

function u16(n) {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(n, 0);
  return b;
}
function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n >>> 0, 0);
  return b;
}

/** Minimal ZIP writer — always uses `/` in entry names. */
function writeZip(zipPath, files /* { name:string, data:Buffer }[] */) {
  const fd = openSync(zipPath, "w");
  const central = [];
  let offset = 0;

  for (const file of files) {
    const name = Buffer.from(file.name.replace(/\\/g, "/"), "utf8");
    const data = file.data;
    const compressed = deflateRawSync(data, { level: 9 });
    const useStore = compressed.length >= data.length;
    const payload = useStore ? data : compressed;
    const method = useStore ? 0 : 8;
    const crc = crc32(data) >>> 0;

    const local = Buffer.concat([
      u32(0x04034b50),
      u16(20),
      u16(0),
      u16(method),
      u16(0),
      u16(0),
      u32(crc),
      u32(payload.length),
      u32(data.length),
      u16(name.length),
      u16(0),
      name,
    ]);
    writeSync(fd, local);
    writeSync(fd, payload);
    const localOffset = offset;
    offset += local.length + payload.length;

    central.push(
      Buffer.concat([
        u32(0x02014b50),
        u16(20),
        u16(20),
        u16(0),
        u16(method),
        u16(0),
        u16(0),
        u32(crc),
        u32(payload.length),
        u32(data.length),
        u16(name.length),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(localOffset),
        name,
      ]),
    );
  }

  const centralStart = offset;
  for (const c of central) {
    writeSync(fd, c);
    offset += c.length;
  }
  const centralSize = offset - centralStart;
  const end = Buffer.concat([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(files.length),
    u16(files.length),
    u32(centralSize),
    u32(centralStart),
    u16(0),
  ]);
  writeSync(fd, end);
  closeSync(fd);
}

function main() {
  console.log("==> Ensuring standalone static/public");
  ensureStandaloneAssets();

  const id = stamp();
  mkdirSync(releases, { recursive: true });
  const stageRoot = join(releases, `_stage-${id}`);
  const dest = join(stageRoot, "provenpaper");
  rmSync(stageRoot, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });

  console.log("==> Staging provenpaper/");
  cpSync(standalone, dest, { recursive: true });
  for (const f of walkFiles(dest)) {
    if (f.endsWith(`${sep}.env.local`) || f.endsWith("/.env.local")) {
      rmSync(f, { force: true });
    }
  }

  const files = walkFiles(stageRoot).map((full) => ({
    name: relative(stageRoot, full).split(sep).join("/"),
    data: readFileSync(full),
  }));

  const zipPath = join(releases, `provenpaper-vps-${id}.zip`);
  rmSync(zipPath, { force: true });
  console.log(`==> Writing ${files.length} entries with forward-slash paths`);
  writeZip(zipPath, files);

  rmSync(stageRoot, { recursive: true, force: true });
  copyFileSync(
    join(root, "scripts", "vps-unzip-setup.sh"),
    join(releases, "vps-unzip-setup.sh"),
  );

  const sizeMb = (statSync(zipPath).size / (1024 * 1024)).toFixed(2);
  const sample = files.find((f) => f.name.endsWith("server.js"));
  console.log(`OK: ${zipPath} (${sizeMb} MB)`);
  console.log(`sample entry: ${sample?.name || "(no server.js)"}`);
  console.log("Upload zip + releases/vps-unzip-setup.sh to /var/www/provenpaper/");
}

main();
