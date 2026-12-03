import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Snackbar } from "../components/Snackbar";
import { useReviews } from "../hooks/useReviews";
import { api, getErrorMessage } from "../services/api";
import type { HighlightKind, Review } from "../types";
import { formatDateTime } from "../utils/format";
import {
  filterAndSortReviews,
  SortOption,
} from "../utils/reviews";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "date-desc", label: "Date (newest first)" },
  { value: "date-asc", label: "Date (oldest first)" },
  { value: "title-asc", label: "Title (A-Z)" },
  { value: "title-desc", label: "Title (Z-A)" },
];

function highlightClass(kind: HighlightKind | undefined): string {
  return kind ? `row-highlight-${kind}` : "";
}

export function ReviewsListPage() {
  const { reviews, loading, error, highlights, refresh, markDeleted, clearHighlight } =
    useReviews();

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("date-desc");
  const [deletedReview, setDeletedReview] = useState<Review | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const visibleReviews = useMemo(
    () => filterAndSortReviews(reviews, search, sort),
    [reviews, search, sort]
  );

  useEffect(() => {
    if (!deletedReview) {
      return;
    }
    const timer = setTimeout(() => {
      setDeletedReview(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [deletedReview]);

  async function handleDelete(review: Review): Promise<void> {
    setActionError(null);
    setPendingDeleteId(review.id);
    try {
      await api.deleteReview(review.id);
      markDeleted(review);
      setDeletedReview(review);
    } catch (caught) {
      setActionError(getErrorMessage(caught));
    } finally {
      setPendingDeleteId(null);
    }
  }

  async function handleUndo(): Promise<void> {
    const snapshot = deletedReview;
    if (!snapshot) {
      return;
    }

    setDeletedReview(null);
    setActionError(null);
    clearHighlight(snapshot.id);

    try {
      await api.restoreReview(snapshot.id, {
        title: snapshot.title,
        content: snapshot.content,
      });
      await refresh(true);
    } catch (caught) {
      setActionError(getErrorMessage(caught));
    }
  }

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <h1>Reviews</h1>
          <p className="page-subtitle">
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"} in
            total. Updates appear live.
          </p>
        </div>
        <Link to="/new" className="button button-primary">
          Create Review
        </Link>
      </div>

      <div className="toolbar">
        <div className="field field-inline">
          <label htmlFor="search">Search</label>
          <input
            id="search"
            type="search"
            value={search}
            placeholder="Search by title or content"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="field field-inline">
          <label htmlFor="sort">Sort by</label>
          <select
            id="sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortOption)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <div className="notice notice-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="button button-small"
            onClick={() => void refresh()}
          >
            Retry
          </button>
        </div>
      ) : null}

      {actionError ? (
        <div className="notice notice-error" role="alert">
          <span>{actionError}</span>
          <button
            type="button"
            className="button button-small"
            onClick={() => setActionError(null)}
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {loading && reviews.length === 0 ? (
        <p className="state-message">Loading reviews...</p>
      ) : visibleReviews.length === 0 ? (
        <p className="state-message">
          {reviews.length === 0
            ? "No reviews yet. Create the first one!"
            : "No reviews match your search."}
        </p>
      ) : (
        <div className="table-wrapper">
          <table className="review-table">
            <thead>
              <tr>
                <th className="col-index">#</th>
                <th className="col-title">Title</th>
                <th className="col-content">Content</th>
                <th className="col-date">Date-time</th>
                <th className="col-actions">Edit</th>
                <th className="col-actions">Delete</th>
              </tr>
            </thead>
            <tbody>
              {visibleReviews.map((review, index) => (
                <tr
                  key={review.id}
                  className={highlightClass(highlights[review.id])}
                >
                  <td className="col-index">{index + 1}</td>
                  <td className="col-title">{review.title}</td>
                  <td className="col-content">{review.content}</td>
                  <td className="col-date">
                    {formatDateTime(review.createdAt)}
                  </td>
                  <td className="col-actions">
                    <Link
                      to={`/${review.id}`}
                      className="button button-small"
                    >
                      Edit
                    </Link>
                  </td>
                  <td className="col-actions">
                    <button
                      type="button"
                      className="button button-small button-danger"
                      onClick={() => void handleDelete(review)}
                      disabled={
                        pendingDeleteId === review.id ||
                        highlights[review.id] === "deleted"
                      }
                    >
                      {pendingDeleteId === review.id ? "..." : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {deletedReview ? (
        <Snackbar
          message={`Review "${deletedReview.title}" deleted.`}
          actionLabel="Undo"
          onAction={() => void handleUndo()}
          onDismiss={() => setDeletedReview(null)}
        />
      ) : null}
    </section>
  );
}
