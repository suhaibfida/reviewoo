import { describe, expect, it } from "vitest";
import type { Review } from "../src/types";
import { filterAndSortReviews } from "../src/utils/reviews";

const reviews: Review[] = [
  {
    id: "1",
    title: "Banana",
    content: "A yellow fruit",
    createdAt: "2026-01-01T10:00:00.000Z",
    updatedAt: "2026-01-01T10:00:00.000Z",
  },
  {
    id: "2",
    title: "Apple",
    content: "A red fruit",
    createdAt: "2026-01-03T10:00:00.000Z",
    updatedAt: "2026-01-03T10:00:00.000Z",
  },
  {
    id: "3",
    title: "Cherry",
    content: "Small red fruit",
    createdAt: "2026-01-02T10:00:00.000Z",
    updatedAt: "2026-01-02T10:00:00.000Z",
  },
];

describe("filterAndSortReviews", () => {
  it("sorts by newest first by default", () => {
    expect(filterAndSortReviews(reviews, "", "date-desc").map((r) => r.id)).toEqual([
      "2",
      "3",
      "1",
    ]);
  });

  it("sorts by oldest first", () => {
    expect(filterAndSortReviews(reviews, "", "date-asc").map((r) => r.id)).toEqual([
      "1",
      "3",
      "2",
    ]);
  });

  it("sorts by title ascending and descending", () => {
    expect(filterAndSortReviews(reviews, "", "title-asc").map((r) => r.title)).toEqual([
      "Apple",
      "Banana",
      "Cherry",
    ]);
    expect(
      filterAndSortReviews(reviews, "", "title-desc").map((r) => r.title)
    ).toEqual(["Cherry", "Banana", "Apple"]);
  });

  it("searches by title and content case-insensitively", () => {
    expect(filterAndSortReviews(reviews, "red", "date-desc").map((r) => r.id)).toEqual([
      "2",
      "3",
    ]);
    expect(filterAndSortReviews(reviews, "BANANA", "date-desc").map((r) => r.id)).toEqual([
      "1",
    ]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(filterAndSortReviews(reviews, "kiwi", "date-desc")).toEqual([]);
  });

  it("does not mutate the input array", () => {
    const copy = [...reviews];
    filterAndSortReviews(reviews, "", "title-asc");
    expect(reviews).toEqual(copy);
  });
});
