import { Request, Response } from "express";
import { ApiError } from "../middleware/apiError";
import { validateReviewInput } from "../middleware/validate";
import { reviewService } from "../services/review.service";
import {
  emitReviewCreated,
  emitReviewDeleted,
  emitReviewUpdated,
} from "../websocket/socket";

function readId(req: Request): string {
  const { id } = req.params;
  if (!id || typeof id !== "string") {
    throw new ApiError(400, "Review id is required");
  }
  return id;
}

function readInput(req: Request) {
  const { data, errors } = validateReviewInput(req.body);
  if (errors.length > 0) {
    throw new ApiError(400, errors.join(". "));
  }
  return data;
}

export const reviewController = {
  async list(_req: Request, res: Response): Promise<void> {
    const reviews = await reviewService.list();
    res.json(reviews);
  },

  async get(req: Request, res: Response): Promise<void> {
    const review = await reviewService.getById(readId(req));
    if (!review) {
      throw new ApiError(404, "Review not found");
    }
    res.json(review);
  },

  async create(req: Request, res: Response): Promise<void> {
    const input = readInput(req);
    const review = await reviewService.create(input);
    emitReviewCreated(review);
    res.status(201).json(review);
  },

  async update(req: Request, res: Response): Promise<void> {
    const id = readId(req);
    const input = readInput(req);
    const review = await reviewService.update(id, input);
    emitReviewUpdated(review);
    res.json(review);
  },

  async remove(req: Request, res: Response): Promise<void> {
    const review = await reviewService.remove(readId(req));
    emitReviewDeleted(review);
    res.json(review);
  },

  async restore(req: Request, res: Response): Promise<void> {
    const id = readId(req);
    const input = readInput(req);
    const review = await reviewService.restore(id, input);
    emitReviewCreated(review);
    res.status(201).json(review);
  },
};
