import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="page page-narrow">
      <h1>Page not found</h1>
      <p className="page-subtitle">
        The page you are looking for does not exist.
      </p>
      <Link to="/" className="button button-primary">
        Back to reviews
      </Link>
    </section>
  );
}
