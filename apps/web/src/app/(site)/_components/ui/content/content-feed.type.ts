import type { ReactNode } from "react";

export type ThoughtFeedItem = Readonly<{
  id: string;
  published_at: string;
  body: ReactNode;
}>;
export type ContentFeedProps<Item extends ThoughtFeedItem> = Readonly<{
  items: readonly Item[];
  page?: number;
  visibility?: (item: Item) => ReactNode;
  actions?: (item: Item) => ReactNode;
}>;
