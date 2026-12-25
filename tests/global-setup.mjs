import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
// O Vitest define NODE_ENV=test, mas o Next.js precisa de "production" aqui.
const env = { ...process.env, NODE_ENV: "production" };
const STARTUP_TIMEOUT_MS = 30_000;

// Faz o build e sobe o servidor uma única vez, antes de todos os testes.
export default async function setup(project) {
  const build = spawnSync(process.execPath, [nextBin, "build"], {
    env,
    stdio: "inherit",
  });
  if (build.status !== 0) {
    throw new Error("O build do Next.js falhou.");
  }

  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  // Executa o Next.js sem passar pelo npm, para o sinal chegar ao servidor.
  const server = spawn(
    process.execPath,
    [nextBin, "start", "--hostname", "127.0.0.1", "--port", String(port)],
    { env, stdio: "inherit" },
  );
  const exited = once(server, "exit");

  // Garante o desligamento mesmo se o Vitest for encerrado antes do teardown.
  const killServer = () => server.kill("SIGKILL");
  process.once("exit", killServer);

  async function stopServer() {
    server.kill("SIGTERM");
    const forceKill = setTimeout(killServer, 5_000);
    await exited;
    clearTimeout(forceKill);
    process.off("exit", killServer);
  }

  try {
    await waitForServer(baseUrl, server);
  } catch (error) {
    await stopServer();
    throw error;
  }

  project.provide("baseUrl", baseUrl);
  return stopServer;
}

async function getFreePort() {
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address();
  probe.close();
  await once(probe, "close");
  return port;
}

async function waitForServer(url, server) {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (server.exitCode !== null || server.signalCode !== null) {
      throw new Error("O servidor encerrou antes de ficar pronto.");
    }
    try {
      // Qualquer resposta HTTP serve: o status é verificado nos testes.
      await fetch(url, { signal: AbortSignal.timeout(2_000) });
      return;
    } catch {
      await sleep(200);
    }
  }
  throw new Error("O servidor não respondeu a tempo.");
}
