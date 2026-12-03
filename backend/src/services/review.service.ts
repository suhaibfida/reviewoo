import { Review } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { ReviewInput } from "../middleware/validate";

export const reviewService = {
  list(): Promise<Review[]> {
    return prisma.review.findMany({ orderBy: { createdAt: "desc" } });
  },

  getById(id: string): Promise<Review | null> {
    return prisma.review.findUnique({ where: { id } });
  },

  create(input: ReviewInput): Promise<Review> {
    return prisma.review.create({ data: input });
  },

  update(id: string, input: ReviewInput): Promise<Review> {
    return prisma.review.update({ where: { id }, data: input });
  },

  remove(id: string): Promise<Review> {
    return prisma.review.delete({ where: { id } });
  },

  async restore(id: string, input: ReviewInput): Promise<Review> {
    const existing = await prisma.review.findUnique({ where: { id } });
    if (existing) {
      return existing;
    }

    try {
      return await prisma.review.create({ data: { id, ...input } });
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === "P2002") {
        const concurrent = await prisma.review.findUnique({ where: { id } });
        if (concurrent) {
          return concurrent;
        }
      }
      throw error;
    }
  },
};
