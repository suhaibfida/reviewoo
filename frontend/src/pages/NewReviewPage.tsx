import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ReviewForm } from "../components/ReviewForm";
import { api, getErrorMessage } from "../services/api";

export function NewReviewPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(title: string, content: string): Promise<void> {
    setSubmitting(true);
    setError(null);

    try {
      await api.createReview({ title, content });
      navigate("/");
    } catch (caught) {
      setError(getErrorMessage(caught));
      setSubmitting(false);
    }
  }

  return (
    <section className="page page-narrow">
      <div className="page-header">
        <div>
          <h1>New Review</h1>
          <p className="page-subtitle">Share your thoughts with everyone.</p>
        </div>
        <Link to="/" className="button">
          Back to list
        </Link>
      </div>

      <div className="page-card">
        <ReviewForm
          submitLabel="Save"
          submitting={submitting}
          serverError={error}
          onSubmit={(title, content) => void handleSubmit(title, content)}
          onCancel={() => navigate("/")}
        />
      </div>
    </section>
  );
}
