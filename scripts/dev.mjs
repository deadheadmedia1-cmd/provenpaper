import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const value = (flags, fallback) => {
  let result = fallback;
  for (let i = 0; i < args.length; i++)
    if (flags.includes(args[i]) && args[i + 1]) result = args[i + 1];
  return result;
};
const child = spawn(
  process.execPath,
  [
    require.resolve("next/dist/bin/next"),
    "dev",
    "--webpack",
    "--hostname",
    value(["--host", "--hostname"], "0.0.0.0"),
    "--port",
    value(["--port"], "3000"),
  ],
  { stdio: "inherit", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } },
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code || 0));
