export interface Review {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewPayload {
  title: string;
  content: string;
}

export type HighlightKind = "created" | "updated" | "deleted";
