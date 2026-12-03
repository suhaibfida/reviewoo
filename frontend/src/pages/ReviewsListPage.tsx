import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Snackbar } from "../components/Snackbar";
import { useReviews } from "../hooks/useReviews";
import { api, getErrorMessage } from "../services/api";
import type { HighlightKind, Review } from "../types";
import { formatDateTime } from "../utils/format";
import { filterAndSortReviews, type SortOption } from "../utils/reviews";

interface ReviewsListPageProps {
  search: string;
  onSearchChange: (search: string) => void;
  sort: SortOption;
}

function highlightClass(kind: HighlightKind | undefined): string {
  return kind ? `row-highlight-${kind}` : "";
}

export function ReviewsListPage({
  search,
  onSearchChange,
  sort,
}: ReviewsListPageProps) {
  const { reviews, loading, error, highlights, refresh, markDeleted, clearHighlight } =
    useReviews();

  const [deletedReview, setDeletedReview] = useState<Review | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const visibleReviews = useMemo(
    () => filterAndSortReviews(reviews, search, sort),
    [reviews, search, sort]
  );
  const recentCount = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return reviews.filter((review) => Date.parse(review.createdAt) >= weekAgo).length;
  }, [reviews]);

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
    <section className="page page-dashboard">
      <div className="page-hero">
        <div className="page-hero-content">
          <span className="eyebrow">
            <span className="live-dot" aria-hidden="true" />
            Live review board
          </span>
          <h1>Reviews</h1>
          <p className="page-subtitle">
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"} in
            total. Updates appear live.
          </p>
        </div>
        <Link to="/new" className="button button-primary button-lg">
          <span aria-hidden="true">+</span> Create review
        </Link>
      </div>

      <div className="dashboard-layout">
        <div className="dashboard-content">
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
        <div className="empty-state" role="status"><span className="loading-orb" /><strong>Gathering your reviews</strong><span>Just a moment while the board loads.</span></div>
      ) : visibleReviews.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">{reviews.length === 0 ? "✦" : "⌕"}</span>
          <strong>{reviews.length === 0 ? "Your board starts here" : "No reviews found"}</strong>
          <span>{reviews.length === 0 ? "Capture the first thought and keep your team in the loop." : "Try another title or keyword, or clear your search."}</span>
          {reviews.length === 0 ? <Link to="/new" className="button button-primary">Create your first review</Link> : <button type="button" className="button" onClick={() => onSearchChange("")}>Clear search</button>}
        </div>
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
                  <td className="col-index" data-label="#">
                    {index + 1}
                  </td>
                  <td className="col-title" data-label="Title">
                    {review.title}
                  </td>
                  <td className="col-content" data-label="Content">
                    {review.content}
                  </td>
                  <td className="col-date" data-label="Date">
                    {formatDateTime(review.createdAt)}
                  </td>
                  <td className="col-actions" data-label="Edit">
                    <Link
                      to={`/${review.id}`}
                      className="button button-small"
                    >
                      Edit
                    </Link>
                  </td>
                  <td className="col-actions" data-label="Delete">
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

        </div>
        <aside className="dashboard-sidebar" aria-label="Review controls">
          <div className="review-stats" aria-label="Review summary">
            <article className="stat-card">
              <span className="stat-icon stat-icon-purple" aria-hidden="true">✦</span>
              <div><span className="stat-label">All reviews</span><strong>{reviews.length}</strong></div>
              <span className="stat-note">In your workspace</span>
            </article>
            <article className="stat-card">
              <span className="stat-icon stat-icon-green" aria-hidden="true">↗</span>
              <div><span className="stat-label">This week</span><strong>{recentCount}</strong></div>
              <span className="stat-note">Added in the last 7 days</span>
            </article>
            <article className="stat-card stat-card-live">
              <span className="live-dot" aria-hidden="true" />
              <div><span className="stat-label">Board status</span><strong>Live</strong></div>
              <span className="stat-note">Changes sync instantly</span>
            </article>
          </div>

        </aside>
      </div>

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
