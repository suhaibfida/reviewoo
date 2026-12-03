import "dotenv/config";
import http from "node:http";
import { app } from "./app";
import { prisma } from "./lib/prisma";
import { initSocketServer } from "./websocket/socket";

const PORT = Number(process.env.PORT) || 4000;

const server = http.createServer(app);

initSocketServer(server);

server.listen(PORT, () => {
  console.log(`Live Reviews API listening on http://localhost:${PORT}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
