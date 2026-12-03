import type { Review, ReviewPayload } from "../types";

const API_BASE = (
  import.meta.env.VITE_API_URL ?? "http://localhost:4000/api"
).replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function parseBody(text: string): unknown {
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  const body = parseBody(await response.text());

  if (!response.ok) {
    const message =
      (body as { error?: string } | null)?.error ??
      `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }

  return body as T;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

export const api = {
  getReviews(): Promise<Review[]> {
    return request<Review[]>("/reviews");
  },

  getReview(id: string): Promise<Review> {
    return request<Review>(`/reviews/${encodeURIComponent(id)}`);
  },

  createReview(payload: ReviewPayload): Promise<Review> {
    return request<Review>("/reviews", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateReview(id: string, payload: ReviewPayload): Promise<Review> {
    return request<Review>(`/reviews/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteReview(id: string): Promise<Review> {
    return request<Review>(`/reviews/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  restoreReview(id: string, payload: ReviewPayload): Promise<Review> {
    return request<Review>(`/reviews/${encodeURIComponent(id)}/restore`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
