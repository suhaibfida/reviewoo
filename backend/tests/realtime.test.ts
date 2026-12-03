import { randomUUID } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { io as createClient, Socket as ClientSocket } from "socket.io-client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

interface StoredReview {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

const { store } = vi.hoisted(() => ({
  store: new Map<string, StoredReview>(),
}));

vi.mock("../src/lib/prisma", () => ({
  prisma: {
    review: {
      findMany: vi.fn(async () => Array.from(store.values())),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        return store.get(where.id) ?? null;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const now = new Date();
        const review: StoredReview = {
          id: (data.id as string) ?? randomUUID(),
          title: data.title as string,
          content: data.content as string,
          createdAt: now,
          updatedAt: now,
        };
        store.set(review.id, review);
        return review;
      }),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Record<string, unknown>;
        }) => {
          const existing = store.get(where.id);
          if (!existing) {
            throw new Error("not found");
          }
          const updated = { ...existing, ...data } as StoredReview;
          store.set(where.id, updated);
          return updated;
        }
      ),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        const existing = store.get(where.id);
        if (!existing) {
          throw new Error("not found");
        }
        store.delete(where.id);
        return existing;
      }),
    },
  },
}));

import { createApp } from "../src/app";
import { initSocketServer } from "../src/websocket/socket";

function once<T>(socket: ClientSocket, event: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out waiting for "${event}"`)),
      4000
    );
    socket.once(event, (payload: T) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

describe("REST + Socket.IO integration", () => {
  let server: http.Server;
  let client: ClientSocket;
  let baseUrl: string;

  beforeAll(async () => {
    server = http.createServer(createApp());
    initSocketServer(server);

    await new Promise<void>((resolve) => server.listen(0, resolve));
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://localhost:${port}`;

    client = createClient(baseUrl, {
      transports: ["websocket"],
      forceNew: true,
    });

    await new Promise<void>((resolve, reject) => {
      client.once("connect", () => resolve());
      client.once("connect_error", (error) => reject(error));
    });
  });

  afterAll(async () => {
    client?.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("broadcasts review-created, review-updated and review-deleted to clients", async () => {
    const createdEvent = once<StoredReview>(client, "review-created");
    const createResponse = await fetch(`${baseUrl}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Live", content: "Socket test" }),
    });
    expect(createResponse.status).toBe(201);
    const created = await createdEvent;
    expect(created.title).toBe("Live");

    const updatedEvent = once<StoredReview>(client, "review-updated");
    const updateResponse = await fetch(
      `${baseUrl}/api/reviews/${created.id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Live updated", content: "New" }),
      }
    );
    expect(updateResponse.status).toBe(200);
    const updated = await updatedEvent;
    expect(updated.id).toBe(created.id);
    expect(updated.title).toBe("Live updated");

    const deletedEvent = once<StoredReview>(client, "review-deleted");
    const deleteResponse = await fetch(
      `${baseUrl}/api/reviews/${created.id}`,
      { method: "DELETE" }
    );
    expect(deleteResponse.status).toBe(200);
    const deleted = await deletedEvent;
    expect(deleted.id).toBe(created.id);
  });
});
