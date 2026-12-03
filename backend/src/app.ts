import cors from "cors";
import express, { Express } from "express";
import { getAllowedOrigins } from "./lib/origins";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import reviewRoutes from "./routes/review.routes";

export function createApp(): Express {
  const app = express();

  app.use(cors({ origin: getAllowedOrigins() }));
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/reviews", reviewRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
