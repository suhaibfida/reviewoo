export interface ReviewInput {
  title: string;
  content: string;
}

const MAX_TITLE_LENGTH = 200;
const MAX_CONTENT_LENGTH = 5000;

export interface ValidationResult {
  data: ReviewInput;
  errors: string[];
}

export function validateReviewInput(body: unknown): ValidationResult {
  const payload = (body ?? {}) as Record<string, unknown>;

  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const content =
    typeof payload.content === "string" ? payload.content.trim() : "";

  const errors: string[] = [];

  if (!title) {
    errors.push("Title is required");
  } else if (title.length > MAX_TITLE_LENGTH) {
    errors.push(`Title must be at most ${MAX_TITLE_LENGTH} characters`);
  }

  if (!content) {
    errors.push("Content is required");
  } else if (content.length > MAX_CONTENT_LENGTH) {
    errors.push(`Content must be at most ${MAX_CONTENT_LENGTH} characters`);
  }

  return { data: { title, content }, errors };
}
