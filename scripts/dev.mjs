// Installs anything missing, then starts the backend and the frontend together.
// Uses only Node built-ins, because it runs before any package is installed.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const windows = process.platform === "win32";
const BACKEND_PORT = 8000;
const FRONTEND_PORT = 3000;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit", ...options });
  if (result.error?.code === "ENOENT") {
    fail(`${command} is not installed. See docs/STATUS.md for what to install.`);
  }
  return result.status === 0;
}

function manifestHash() {
  const hash = createHash("sha256");
  for (const file of ["package.json", "package-lock.json", "frontend/package.json"]) {
    const path = join(root, file);
    if (existsSync(path)) hash.update(readFileSync(path));
  }
  return hash.digest("hex");
}

// Skipped when nothing changed, so that later starts work without a network connection.
function installNodePackages() {
  const stamp = join(root, "node_modules", ".accountable-install");
  if (existsSync(stamp) && readFileSync(stamp, "utf8") === manifestHash()) return;
  console.log("Installing Node packages...");
  const npmCli = process.env.npm_execpath;
  if (!npmCli) fail("Run this script with: npm run dev");
  const args = [npmCli, "install", "--no-audit", "--no-fund", "--prefer-offline"];
  if (!run(process.execPath, args)) fail("Could not install the Node packages.");
  writeFileSync(stamp, manifestHash());
}

function installPythonPackages() {
  if (run("uv", ["sync", "--frozen", "--offline", "--quiet"], { stdio: "ignore" })) return;
  console.log("Installing Python packages...");
  if (!run("uv", ["sync", "--frozen"])) fail("Could not install the Python packages.");
}

function portIsFree(port) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(false));
    server.listen(port, "127.0.0.1", () => server.close(() => resolve(true)));
  });
}

function startServers() {
  const python = join(root, ".venv", windows ? "Scripts/python.exe" : "bin/python");
  const next = createRequire(join(root, "frontend", "package.json")).resolve("next/dist/bin/next");
  const children = [
    spawn(
      python,
      ["-m", "uvicorn", "accountable.main:app", "--app-dir", "backend"].concat([
        "--host",
        "127.0.0.1",
        "--port",
        String(BACKEND_PORT),
        // Next's proxy drops idle connections after 5 seconds, uvicorn's default too. The
        // backend must wait longer, or a request can be sent down a connection it is closing.
        "--timeout-keep-alive",
        "75",
      ]),
      { cwd: root, stdio: "inherit" },
    ),
    spawn(process.execPath, [next, "dev", "-H", "127.0.0.1", "-p", String(FRONTEND_PORT)], {
      cwd: join(root, "frontend"),
      stdio: "inherit",
      env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
    }),
  ];

  let stopping = false;
  function stop(exitCode) {
    if (stopping) return;
    stopping = true;
    process.exitCode = exitCode;
    for (const child of children) {
      if (child.exitCode !== null) continue;
      // Windows does not pass signals on, so the whole process tree is ended.
      if (windows) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"]);
      else child.kill("SIGTERM");
    }
  }

  for (const child of children) {
    child.on("exit", (code) => stop(code ?? 1));
    child.on("error", (error) => {
      console.error(error.message);
      stop(1);
    });
  }
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => stop(0));
  console.log(`Accountable is starting at http://localhost:${FRONTEND_PORT}`);
}

installNodePackages();
installPythonPackages();

if (!process.argv.includes("--install-only")) {
  for (const port of [BACKEND_PORT, FRONTEND_PORT]) {
    if (!(await portIsFree(port))) {
      fail(`Port ${port} is already in use. Is Accountable already running?`);
    }
  }
  startServers();
}
