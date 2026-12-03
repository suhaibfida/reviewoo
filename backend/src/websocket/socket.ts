import type { Server as HttpServer } from "node:http";
import type { Review } from "@prisma/client";
import { Server, Socket } from "socket.io";
import { getAllowedOrigins } from "../lib/origins";

let io: Server | null = null;

export function initSocketServer(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: getAllowedOrigins(),
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket: Socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on("disconnect", (reason: string) => {
      console.log(`Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
}

export function getSocketServer(): Server | null {
  return io;
}

function broadcast(event: string, payload: Review): void {
  io?.emit(event, payload);
}

export function emitReviewCreated(review: Review): void {
  broadcast("review-created", review);
}

export function emitReviewUpdated(review: Review): void {
  broadcast("review-updated", review);
}

export function emitReviewDeleted(review: Review): void {
  broadcast("review-deleted", review);
}
