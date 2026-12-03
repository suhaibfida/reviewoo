import { useCallback, useEffect, useRef, useState } from "react";
import { api, getErrorMessage } from "../services/api";
import { getSocket } from "../services/socket";
import type { HighlightKind, Review } from "../types";

const HIGHLIGHT_MS = 3000;

export interface UseReviewsResult {
  reviews: Review[];
  loading: boolean;
  error: string | null;
  highlights: Record<string, HighlightKind>;
  refresh: (silent?: boolean) => Promise<void>;
  markDeleted: (review: Review) => void;
  clearHighlight: (id: string) => void;
}

export function useReviews(): UseReviewsResult {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [highlights, setHighlights] = useState<Record<string, HighlightKind>>(
    {}
  );
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const upsert = useCallback((review: Review) => {
    setReviews((previous) => {
      const index = previous.findIndex((item) => item.id === review.id);
      if (index === -1) {
        return [review, ...previous];
      }
      const next = [...previous];
      next[index] = review;
      return next;
    });
  }, []);

  const applyHighlight = useCallback((id: string, kind: HighlightKind) => {
    setHighlights((previous) => ({ ...previous, [id]: kind }));

    const existing = timers.current[id];
    if (existing) {
      clearTimeout(existing);
    }

    timers.current[id] = setTimeout(() => {
      delete timers.current[id];
      setHighlights((previous) => {
        if (!(id in previous)) {
          return previous;
        }
        const next = { ...previous };
        delete next[id];
        return next;
      });
      if (kind === "deleted") {
        setReviews((previous) => previous.filter((item) => item.id !== id));
      }
    }, HIGHLIGHT_MS);
  }, []);

  const markDeleted = useCallback(
    (review: Review) => applyHighlight(review.id, "deleted"),
    [applyHighlight]
  );

  const clearHighlight = useCallback((id: string) => {
    const existing = timers.current[id];
    if (existing) {
      clearTimeout(existing);
      delete timers.current[id];
    }
    setHighlights((previous) => {
      if (!(id in previous)) {
        return previous;
      }
      const next = { ...previous };
      delete next[id];
      return next;
    });
  }, []);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const data = await api.getReviews();
      setReviews(data);
      setError(null);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void refresh();

    const socket = getSocket();

    const onCreated = (review: Review) => {
      upsert(review);
      applyHighlight(review.id, "created");
    };
    const onUpdated = (review: Review) => {
      upsert(review);
      applyHighlight(review.id, "updated");
    };
    const onDeleted = (review: Review) => {
      applyHighlight(review.id, "deleted");
    };

    socket.on("review-created", onCreated);
    socket.on("review-updated", onUpdated);
    socket.on("review-deleted", onDeleted);

    return () => {
      socket.off("review-created", onCreated);
      socket.off("review-updated", onUpdated);
      socket.off("review-deleted", onDeleted);
    };
  }, [refresh, upsert, applyHighlight]);

  useEffect(() => {
    const current = timers.current;
    return () => {
      Object.values(current).forEach(clearTimeout);
    };
  }, []);

  return {
    reviews,
    loading,
    error,
    highlights,
    refresh,
    markDeleted,
    clearHighlight,
  };
}
