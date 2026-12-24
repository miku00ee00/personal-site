import "server-only";
import {
  documentText,
  documentTitle,
} from "#lib/shared/content/document.helper";

import { hasAdminSession } from "../auth/session.service";
import {
  listPublicPosts,
  listPublicThoughts,
} from "../content/public-content.service";
import { db } from "../db/db.instance";
import { statistics } from "../db/db.view";
import { readPublicDeskConfiguration } from "./desk-configuration.service";
import { readPublicGuestbook } from "./guestbook.service";

const getStatistics = async () => {
  const [stats] = await db.select().from(statistics);
  return stats;
};

export const getTerminalDirectory = async () => {
  const [posts, thoughts, admin, stats, desk, guestbook] = await Promise.all([
    listPublicPosts(),
    listPublicThoughts(),
    hasAdminSession(),
    getStatistics(),
    readPublicDeskConfiguration(),
    readPublicGuestbook(0),
  ]);
  const intro = desk.items.find((item) => item.type === "intro")?.config;
  return {
    admin,
    posts: posts.map(({ id, title }) => ({ id, title })),
    stats,
    guestbook,
    thoughts: thoughts.map(({ id, published_at, document }) => ({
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
