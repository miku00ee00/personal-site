import "server-only";
import { desc, eq } from "drizzle-orm";

import {
  documentText,
  documentTitle,
} from "#lib/shared/content/document.helper";

import { hasAdminSession } from "../auth/session.service";
import { db } from "../db/db.instance";
import { posts, thoughts } from "../db/db.table";
import { statistics } from "../db/db.view";
import { readPublicDeskConfiguration } from "./desk-configuration.service";
import { readPublicGuestbook } from "./guestbook.service";

const getStatistics = async () => {
  const [stats] = await db.select().from(statistics);
  return stats;
};

export const getTerminalDirectory = async () => {
  const [articles, notes, admin, stats, desk, guestbook] = await Promise.all([
    db
      .select({ id: posts.id, title: posts.title })
      .from(posts)
      .where(eq(posts.status, "show"))
      .orderBy(desc(posts.published_at), posts.id),
    db
      .select({
        id: thoughts.id,
        published_at: thoughts.published_at,
        document: thoughts.content,
      })
      .from(thoughts)
      .where(eq(thoughts.status, "show"))
      .orderBy(desc(thoughts.published_at), thoughts.id),
    hasAdminSession(),
    getStatistics(),
    readPublicDeskConfiguration(),
    readPublicGuestbook(0),
  ]);
  const intro = desk.items.find((item) => item.type === "intro")?.config;
  return {
    admin,
    posts: articles,
    stats,
    guestbook,
    thoughts: notes.map(({ id, published_at, document }) => ({
      id,
      title:
        documentTitle(document) ||
        documentText(document).trim().split("\n")[0].slice(0, 100) ||
        published_at.slice(0, 10),
    })),
    author: intro?.name,
    introduction: [intro?.role, intro?.introduction]
      .filter(Boolean)
      .join("\n\n"),
  };
};
