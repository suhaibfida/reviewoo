import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { EditReviewPage } from "./pages/EditReviewPage";
import { NewReviewPage } from "./pages/NewReviewPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ReviewsListPage } from "./pages/ReviewsListPage";
import type { SortOption } from "./utils/reviews";

type Theme = "light" | "dark";

const THEME_KEY = "live-reviews-theme";

function getInitialTheme(): Theme {
  if (typeof window === "undefined") {
    return "light";
  }
  const stored = window.localStorage.getItem(THEME_KEY);
  if (stored === "light" || stored === "dark") {
    return stored;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="brand-mark"
      role="img"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="brand-gradient"
          x1="6"
          y1="4"
          x2="58"
          y2="60"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#4F46E5" />
          <stop offset="0.52" stopColor="#6366F1" />
          <stop offset="1" stopColor="#0F9D91" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="17" fill="url(#brand-gradient)" />
      <text
        x="32"
        y="46"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontSize="40"
        fontWeight="800"
        letterSpacing="-2"
        fill="#fff"
      >
        R
      </text>
      <circle cx="49" cy="15" r="5" fill="#5EEAD4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("date-desc");
  const location = useLocation();
  const searchContainer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (!searchOpen) return;

    function handlePointerDown(event: PointerEvent): void {
      if (!searchContainer.current?.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") setSearchOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [searchOpen]);

  function toggleTheme(): void {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }

  const isDark = theme === "dark";

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/" className="brand">
            <BrandMark />
            <span className="brand-text">
              <span className="brand-name">Reviewoo</span>
            </span>
          </Link>

          <nav className="app-nav" aria-label="Primary">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `nav-link${isActive ? " nav-link-active" : ""}`
              }
            >
              Reviews
            </NavLink>
            {location.pathname === "/" ? (
              <div className="nav-search-wrap" ref={searchContainer}>
                <button
                  type="button"
                  className={`nav-search-toggle${searchOpen ? " nav-search-toggle-active" : ""}`}
                  aria-label={searchOpen ? "Close search and sort" : "Open search and sort"}
                  aria-expanded={searchOpen}
                  aria-controls="nav-search-panel"
                  onClick={() => setSearchOpen((open) => !open)}
                >
                  <SearchIcon />
                  <span>Search</span>
                </button>
                {searchOpen ? (
                  <div className="nav-search-panel" id="nav-search-panel">
                    <label htmlFor="nav-sort">Sort by</label>
                    <select
                      id="nav-sort"
                      value={sort}
                      onChange={(event) => setSort(event.target.value as SortOption)}
                    >
                      <option value="date-desc">Date (newest first)</option>
                      <option value="date-asc">Date (oldest first)</option>
                      <option value="title-asc">Title (A-Z)</option>
                      <option value="title-desc">Title (Z-A)</option>
                    </select>
                    <label htmlFor="nav-search">Search reviews</label>
                    <input
                      id="nav-search"
                      type="search"
                      value={search}
                      placeholder="Search title or content"
                      onChange={(event) => setSearch(event.target.value)}
                    />
                    <span className="search-panel-hint">Results update as you type.</span>
                  </div>
                ) : null}
              </div>
            ) : null}
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={
                isDark ? "Switch to light mode" : "Switch to dark mode"
              }
              aria-pressed={isDark}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
            </button>
          </nav>
        </div>
      </header>

      <main className="app-main">
        <Routes>
          <Route
            path="/"
            element={
              <ReviewsListPage
                search={search}
                onSearchChange={setSearch}
                sort={sort}
              />
            }
          />
          <Route path="/new" element={<NewReviewPage />} />
          <Route path="/:id" element={<EditReviewPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span className="footer-brand">Reviewoo</span>
          <span className="footer-dot" aria-hidden="true">
            &middot;
          </span>
          <span>Built for real-time feedback</span>
        </div>
      </footer>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}
