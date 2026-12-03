import { NextFunction, Request, Response } from "express";
import { ApiError } from "./apiError";

interface PrismaLikeError {
  name?: string;
  code?: string;
}

function isPrismaError(error: unknown): error is PrismaLikeError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as PrismaLikeError).code === "string"
  );
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (error instanceof ApiError) {
    res.status(error.status).json({ error: error.message });
    return;
  }

  if (
    error instanceof SyntaxError &&
    (error as SyntaxError & { status?: number }).status === 400
  ) {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }

  if (isPrismaError(error)) {
    if (error.code === "P2025") {
      res.status(404).json({ error: "Review not found" });
      return;
    }

    if (error.code === "P2002") {
      res.status(409).json({ error: "Review already exists" });
      return;
    }

    res.status(400).json({ error: "Database request failed" });
    return;
  }

  console.error("Unexpected error:", error);
  res.status(500).json({ error: "Internal server error" });
}
