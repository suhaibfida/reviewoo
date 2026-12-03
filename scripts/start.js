#!/usr/bin/env node
"use strict";

const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const IS_WIN = process.platform === "win32";
const NPM = IS_WIN ? "npm.cmd" : "npm";

const BACKEND_PORT = Number(process.env.PORT) || 4000;
const FRONTEND_PORT = Number(process.env.VITE_PORT) || 5173;
const READY_TIMEOUT_MS = Number(process.env.START_TIMEOUT_MS) || 60_000;

const ANSI = /\u001b\[[0-9;]*m/g;
const children = [];
let shuttingDown = false;

function log(prefix, line) {
  process.stdout.write(`${prefix} ${line}\n`);
}

function stripAnsi(value) {
  return value.replace(ANSI, "");
}

function spawnWorkspace(name, workspace, color) {
  const options = {
    cwd: ROOT,
    env: process.env,
    shell: false,
    stdio: ["ignore", "pipe", "pipe"],
  };

  const child = IS_WIN
    ? spawn(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", `${NPM} run dev --workspace ${workspace}`], options)
    : spawn(NPM, ["run", "dev", "--workspace", workspace], options);

  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");

  const onData = (stream, chunk) => {
    for (const raw of chunk.split(/\r?\n/)) {
      if (!raw) continue;
      const line = stripAnsi(raw);
      log(`${color}[${name}]${"\u001b[0m"}`, line);
      if (onLine) onLine(name, line);
    }
  };

  let onLine = null;
  child.onLine = (handler) => {
    onLine = handler;
  };

  child.stdout.on("data", (chunk) => onData("stdout", chunk));
  child.stderr.on("data", (chunk) => onData("stderr", chunk));

  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    log(`${color}[${name}]${"\u001b[0m"}`, `exited (code ${code}, signal ${signal})`);
    shutdown(code === 0 ? 1 : code || 1);
  });

  child.on("error", (error) => {
    log(`${color}[${name}]${"\u001b[0m"}`, `failed to start: ${error.message}`);
    shutdown(1);
  });

  children.push(child);
  return child;
}

function request(url, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: timeoutMs }, (res) => {
      res.resume();
      res.on("end", () => resolve({ ok: res.statusCode >= 200 && res.statusCode < 400, status: res.statusCode }));
    });
    req.on("timeout", () => {
      req.destroy();
      resolve({ ok: false, status: null, error: "timeout" });
    });
    req.on("error", (error) => resolve({ ok: false, status: null, error: error.message }));
  });
}

function waitFor(label, getUrl, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const attempt = async () => {
      const url = getUrl();
      const result = await request(url);
      if (result.ok) {
        log("\u001b[32m[check]\u001b[0m", `${label} is up at ${url} (HTTP ${result.status})`);
        resolve(url);
        return;
      }
      if (Date.now() > deadline) {
        reject(new Error(`${label} did not become ready at ${url} within ${timeoutMs}ms`));
        return;
      }
      setTimeout(attempt, 500);
    };
    void attempt();
  });
}

function waitForHealth(getUrl, timeoutMs) {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const attempt = () => {
      const url = `${getUrl()}/api/health`;
      const req = http.get(url, { timeout: 3000 }, (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          try {
            const parsed = JSON.parse(body);
            if (res.statusCode === 200 && parsed.status === "ok") {
              log("\u001b[32m[check]\u001b[0m", `backend health check passed at ${url}`);
              resolve(getUrl());
              return;
            }
          } catch {
            // fall through to retry
          }
          retry();
        });
      });
      req.on("timeout", () => {
        req.destroy();
        retry();
      });
      req.on("error", () => retry());
    };

    const retry = () => {
      if (Date.now() > deadline) {
        reject(new Error(`backend health check failed at ${getUrl()}/api/health within ${timeoutMs}ms`));
        return;
      }
      setTimeout(attempt, 500);
    };

    attempt();
  });
}

function killTree(child) {
  if (!child || child.killed) return;
  if (IS_WIN) {
    spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
      shell: false,
    });
  } else {
    child.kill("SIGTERM");
  }
}

function shutdown(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) killTree(child);
  setTimeout(() => process.exit(code), 300);
}

function createTarget(fallbackUrl) {
  let url = fallbackUrl;
  let markDetected;
  const detected = new Promise((resolve) => {
    markDetected = resolve;
  });

  return {
    get: () => url,
    set(next) {
      url = next;
      markDetected(next);
    },
    detected,
  };
}

function waitForDetection(target, timeoutMs) {
  return Promise.race([
    target.detected,
    new Promise((resolve) => setTimeout(() => resolve(target.get()), timeoutMs)),
  ]);
}

function main() {
  const backend = spawnWorkspace("backend", "backend", "\u001b[36m");
  const frontend = spawnWorkspace("frontend", "frontend", "\u001b[35m");

  const backendTarget = createTarget(`http://localhost:${BACKEND_PORT}`);
  const frontendTarget = createTarget(`http://localhost:${FRONTEND_PORT}`);

  backend.onLine((name, line) => {
    const match = line.match(/listening on\s+(https?:\/\/\S+)/i);
    if (match) backendTarget.set(match[1].replace(/\/$/, ""));
  });

  frontend.onLine((name, line) => {
    const local = line.match(/Local:\s+(https?:\/\/\S+)/i);
    const any = line.match(/https?:\/\/localhost:\d+\/?/i);
    const url = local ? local[1] : any && !/another Vite/i.test(line) ? any[0] : null;
    if (url) frontendTarget.set(url.replace(/\/$/, ""));
  });

  (async () => {
    try {
      await Promise.all([
        waitForDetection(backendTarget, READY_TIMEOUT_MS),
        waitForDetection(frontendTarget, READY_TIMEOUT_MS),
      ]);

      const [backendUrl, frontendUrl] = await Promise.all([
        waitForHealth(backendTarget.get, READY_TIMEOUT_MS),
        waitFor("frontend", frontendTarget.get, READY_TIMEOUT_MS),
      ]);

      const reviews = await request(`${backendUrl}/api/reviews`);
      if (!reviews.ok) {
        throw new Error(
          `GET /api/reviews failed (HTTP ${reviews.status}). Check DATABASE_URL and run npm run prisma:migrate.`
        );
      }
      log("\u001b[32m[check]\u001b[0m", `GET /api/reviews responded (HTTP ${reviews.status})`);

      log("\u001b[32m[ready]\u001b[0m", "backend and frontend are running:");
      log("\u001b[32m[ready]\u001b[0m", `  backend  -> ${backendUrl}`);
      log("\u001b[32m[ready]\u001b[0m", `  frontend -> ${frontendUrl}`);
      log("\u001b[32m[ready]\u001b[0m", "Press Ctrl+C to stop both.");
    } catch (error) {
      log("\u001b[31m[fail]\u001b[0m", error.message);
      shutdown(1);
    }
  })();
}

process.on("SIGINT", () => {
  log("\u001b[33m[stop]\u001b[0m", "Shutting down backend and frontend...");
  shutdown(0);
});
process.on("SIGTERM", () => shutdown(0));

main();
