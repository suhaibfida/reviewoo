import type { Review } from "../types";

export type SortOption = "date-desc" | "date-asc" | "title-asc" | "title-desc";

export function filterAndSortReviews(
  reviews: Review[],
  search: string,
  sort: SortOption
): Review[] {
  const term = search.trim().toLowerCase();

  const filtered = term
    ? reviews.filter(
        (review) =>
          review.title.toLowerCase().includes(term) ||
          review.content.toLowerCase().includes(term)
      )
    : reviews;

  const sorted = [...filtered];

  switch (sort) {
    case "date-asc":
      sorted.sort(
        (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
      );
      break;
    case "title-asc":
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case "title-desc":
      sorted.sort((a, b) => b.title.localeCompare(a.title));
      break;
    case "date-desc":
    default:
      sorted.sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
      );
      break;
  }

  return sorted;
}
