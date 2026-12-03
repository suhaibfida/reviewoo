import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ReviewForm } from "../components/ReviewForm";
import { ApiError, api, getErrorMessage } from "../services/api";
import type { Review } from "../types";

export function EditReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [review, setReview] = useState<Review | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (!id) {
      setLoadError("Invalid review id.");
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setLoadError(null);

    api
      .getReview(id)
      .then((data) => {
        if (active) {
          setReview(data);
          setLoading(false);
        }
      })
      .catch((caught) => {
        if (active) {
          setLoadError(
            caught instanceof ApiError && caught.status === 404
              ? "Review not found. It may have been deleted."
              : getErrorMessage(caught)
          );
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleSubmit(
    title: string,
    content: string
  ): Promise<void> {
    if (!id) {
      return;
    }

    setSubmitting(true);
    setActionError(null);

    try {
      await api.updateReview(id, { title, content });
      navigate("/");
    } catch (caught) {
      setActionError(getErrorMessage(caught));
      setSubmitting(false);
    }
  }

  async function handleDelete(): Promise<void> {
    if (!id) {
      return;
    }

    setDeleting(true);
    setActionError(null);

    try {
      await api.deleteReview(id);
      navigate("/");
    } catch (caught) {
      setActionError(getErrorMessage(caught));
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <section className="page page-narrow">
        <p className="state-message">Loading review...</p>
      </section>
    );
  }

  if (loadError || !review) {
    return (
      <section className="page page-narrow">
        <div className="notice notice-error" role="alert">
          <span>{loadError ?? "Review not found."}</span>
        </div>
        <Link to="/" className="button">
          Back to list
        </Link>
      </section>
    );
  }

  return (
    <section className="page page-narrow">
      <div className="page-header">
        <div>
          <h1>Edit Review</h1>
          <p className="page-subtitle">Update the title or content below.</p>
        </div>
        <Link to="/" className="button">
          Back to list
        </Link>
      </div>

      <div className="page-card">
        <ReviewForm
          initialTitle={review.title}
          initialContent={review.content}
          submitLabel="Save changes"
          submitting={submitting}
          deleting={deleting}
          serverError={actionError}
          onSubmit={(title, content) => void handleSubmit(title, content)}
          onCancel={() => navigate("/")}
          onDelete={() => void handleDelete()}
        />
      </div>
    </section>
  );
}
