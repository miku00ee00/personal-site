import "server-only";
import { desc, eq } from "drizzle-orm";

import { queryConfig } from "#lib/server/config/config.service";
import { CONFIG_KEYS } from "#lib/shared/config";
import {
  documentText,
  documentTitle,
} from "#lib/shared/content/document.helper";

import { hasAdminSession } from "../auth/session.service";
import { db } from "../db/db.instance";
import { posts, thoughts } from "../db/db.table";
import { statistics } from "../db/db.view";
import { readPublicGuestbook } from "./guestbook.service";

const getStatistics = async () => {
  const [stats] = await db.select().from(statistics);
  return stats;
};

export const getTerminalDirectory = async () => {
  const [articles, notes, admin, stats, site, guestbook] = await Promise.all([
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
    queryConfig(CONFIG_KEYS.SITE),
    readPublicGuestbook(0),
  ]);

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
    siteTitle: site.title,
    author: site.name,
    introduction: [site.role, site.introduction].filter(Boolean).join("\n\n"),
  };
};
