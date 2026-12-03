import { FormEvent, useEffect, useState } from "react";

interface ReviewFormProps {
  initialTitle?: string;
  initialContent?: string;
  submitLabel: string;
  submitting: boolean;
  serverError?: string | null;
  deleting?: boolean;
  onSubmit: (title: string, content: string) => void;
  onCancel: () => void;
  onDelete?: () => void;
}

export function ReviewForm({
  initialTitle = "",
  initialContent = "",
  submitLabel,
  submitting,
  serverError = null,
  deleting = false,
  onSubmit,
  onCancel,
  onDelete,
}: ReviewFormProps) {
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setTitle(initialTitle);
    setContent(initialContent);
  }, [initialTitle, initialContent]);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    if (!title.trim() || !content.trim()) {
      setFormError("Title and content are required.");
      return;
    }

    setFormError(null);
    onSubmit(title.trim(), content.trim());
  }

  function handleReset(): void {
    setTitle("");
    setContent("");
    setFormError(null);
  }

  const message = formError ?? serverError;

  return (
    <form className="review-form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <div className="field-heading"><label htmlFor="review-title">Title</label><span className="character-count">{title.length}/200</span></div>
        <input
          id="review-title"
          type="text"
          value={title}
          maxLength={200}
          placeholder="A short summary"
          onChange={(event) => setTitle(event.target.value)}
          disabled={submitting || deleting}
        />
      </div>

      <div className="field">
        <div className="field-heading"><label htmlFor="review-content">Your review</label><span className="character-count">{content.length}/5,000</span></div>
        <textarea
          id="review-content"
          value={content}
          rows={8}
          maxLength={5000}
          placeholder="What stood out? Share the details that matter..."
          onChange={(event) => setContent(event.target.value)}
          disabled={submitting || deleting}
        />
      </div>

      {message ? (
        <p className="form-error" role="alert">
          {message}
        </p>
      ) : null}

      <div className="form-actions">
        <button
          type="submit"
          className="button button-primary"
          disabled={submitting || deleting}
        >
          {submitting ? "Saving..." : submitLabel}
        </button>
        <button
          type="button"
          className="button"
          onClick={handleReset}
          disabled={submitting || deleting}
        >
          Reset
        </button>
        <button
          type="button"
          className="button"
          onClick={onCancel}
          disabled={submitting || deleting}
        >
          Cancel
        </button>
        {onDelete ? (
          <button
            type="button"
            className="button button-danger button-push-right"
            onClick={onDelete}
            disabled={submitting || deleting}
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        ) : null}
      </div>
    </form>
  );
}
