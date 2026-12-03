import { randomUUID } from "node:crypto";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

interface StoredReview {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

const { store, emitCreated, emitUpdated, emitDeleted } = vi.hoisted(() => ({
  store: new Map<string, StoredReview>(),
  emitCreated: vi.fn(),
  emitUpdated: vi.fn(),
  emitDeleted: vi.fn(),
}));

vi.mock("../src/lib/prisma", () => ({
  prisma: {
    review: {
      findMany: vi.fn(async () =>
        Array.from(store.values()).sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        )
      ),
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
            const error = new Error("Record not found") as Error & {
              code: string;
            };
            error.code = "P2025";
            throw error;
          }
          const updated: StoredReview = {
            ...existing,
            ...(data as Pick<StoredReview, "title" | "content">),
            updatedAt: new Date(),
          };
          store.set(where.id, updated);
          return updated;
        }
      ),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        const existing = store.get(where.id);
        if (!existing) {
          const error = new Error("Record not found") as Error & {
            code: string;
          };
          error.code = "P2025";
          throw error;
        }
        store.delete(where.id);
        return existing;
      }),
    },
  },
}));

vi.mock("../src/websocket/socket", () => ({
  initSocketServer: vi.fn(),
  getSocketServer: vi.fn(),
  emitReviewCreated: emitCreated,
  emitReviewUpdated: emitUpdated,
  emitReviewDeleted: emitDeleted,
}));

import { createApp } from "../src/app";

const app = createApp();

async function createReview(title = "Great app", content = "Loved it") {
  const response = await request(app)
    .post("/api/reviews")
    .send({ title, content });
  return response;
}

beforeEach(() => {
  store.clear();
  emitCreated.mockClear();
  emitUpdated.mockClear();
  emitDeleted.mockClear();
});

describe("Live Reviews API", () => {
  it("reports health", async () => {
    const response = await request(app).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("creates a review, returns 201 and emits review-created", async () => {
    const response = await createReview();

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      title: "Great app",
      content: "Loved it",
    });
    expect(response.body.id).toBeTruthy();
    expect(emitCreated).toHaveBeenCalledTimes(1);
    expect(emitCreated.mock.calls[0][0].id).toBe(response.body.id);
  });

  it("rejects invalid payloads with 400", async () => {
    const response = await request(app)
      .post("/api/reviews")
      .send({ title: "   ", content: "" });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain("Title is required");
    expect(emitCreated).not.toHaveBeenCalled();
  });

  it("lists reviews with the latest first", async () => {
    const first = await createReview("First", "one");
    const second = await createReview("Second", "two");

    const response = await request(app).get("/api/reviews");

    expect(response.status).toBe(200);
    expect(response.body.map((review: StoredReview) => review.id)).toEqual([
      second.body.id,
      first.body.id,
    ]);
  });

  it("returns 404 for a missing review", async () => {
    const response = await request(app).get("/api/reviews/does-not-exist");
    expect(response.status).toBe(404);
  });

  it("updates a review and emits review-updated", async () => {
    const created = await createReview();

    const response = await request(app)
      .put(`/api/reviews/${created.body.id}`)
      .send({ title: "Updated", content: "New content" });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: created.body.id,
      title: "Updated",
      content: "New content",
    });
    expect(emitUpdated).toHaveBeenCalledTimes(1);
  });

  it("returns 404 when updating a missing review", async () => {
    const response = await request(app)
      .put("/api/reviews/missing")
      .send({ title: "Updated", content: "New content" });

    expect(response.status).toBe(404);
  });

  it("deletes a review and emits review-deleted", async () => {
    const created = await createReview();

    const response = await request(app).delete(
      `/api/reviews/${created.body.id}`
    );

    expect(response.status).toBe(200);
    expect(store.has(created.body.id)).toBe(false);
    expect(emitDeleted).toHaveBeenCalledTimes(1);
  });

  it("restores a deleted review with the same id", async () => {
    const created = await createReview();
    await request(app).delete(`/api/reviews/${created.body.id}`);

    const response = await request(app)
      .post(`/api/reviews/${created.body.id}/restore`)
      .send({ title: created.body.title, content: created.body.content });

    expect(response.status).toBe(201);
    expect(response.body.id).toBe(created.body.id);
    expect(store.has(created.body.id)).toBe(true);
    expect(emitCreated).toHaveBeenCalledTimes(2);
  });

  it("restore is idempotent when the review still exists", async () => {
    const created = await createReview();

    const response = await request(app)
      .post(`/api/reviews/${created.body.id}/restore`)
      .send({ title: "ignored", content: "ignored" });

    expect(response.status).toBe(201);
    expect(response.body.title).toBe("Great app");
    expect(store.size).toBe(1);
  });
});
