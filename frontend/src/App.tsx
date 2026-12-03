import { Link, Route, Routes } from "react-router-dom";
import { EditReviewPage } from "./pages/EditReviewPage";
import { NewReviewPage } from "./pages/NewReviewPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ReviewsListPage } from "./pages/ReviewsListPage";

export default function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/" className="brand">
            Live Reviews
          </Link>
          <span className="brand-tag">Real-time review board</span>
        </div>
      </header>

      <main className="app-main">
        <Routes>
          <Route path="/" element={<ReviewsListPage />} />
          <Route path="/new" element={<NewReviewPage />} />
          <Route path="/:id" element={<EditReviewPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="app-footer">
        <span>Live Reviews</span>
      </footer>
    </div>
  );
}
