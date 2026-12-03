import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../src/services/api";

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200): Promise<Response> {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  );
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api service", () => {
  it("fetches the review list", async () => {
    fetchMock.mockReturnValueOnce(jsonResponse([]));

    const result = await api.getReviews();

    expect(result).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:4000/api/reviews");
    expect(options.method).toBeUndefined();
    expect(options.headers["Content-Type"]).toBe("application/json");
  });

  it("creates a review with a JSON body", async () => {
    fetchMock.mockReturnValueOnce(
      jsonResponse(
        {
          id: "1",
          title: "Hello",
          content: "World",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        201
      )
    );

    const review = await api.createReview({ title: "Hello", content: "World" });

    expect(review.id).toBe("1");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:4000/api/reviews");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({
      title: "Hello",
      content: "World",
    });
  });

  it("throws an ApiError with the server message", async () => {
    fetchMock.mockReturnValueOnce(
      jsonResponse({ error: "Review not found" }, 404)
    );

    const error = await api.getReview("missing").catch((caught) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 404,
      message: "Review not found",
    });
  });

  it("encodes ids in the URL", async () => {
    fetchMock.mockReturnValueOnce(jsonResponse({}));

    await api.deleteReview("a/b c");

    const [url] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:4000/api/reviews/a%2Fb%20c");
  });
});
