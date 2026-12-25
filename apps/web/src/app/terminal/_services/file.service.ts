import "server-only";
import { readFile as readText } from "node:fs/promises";
import { join } from "node:path";

import {
  resolveRobots,
  resolveSitemap,
} from "next/dist/build/webpack/loaders/metadata/resolve-route-data";

import { queryConfig } from "#lib/server/config/config.service";
import {
  queryFeed,
  queryLlms,
  querySitemap,
} from "#lib/server/content/public-files.service";
import { LIKES, SITE, VISITS } from "#lib/shared/config";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { robots } from "#lib/shared/routes/site-metadata.helper";
import { paths } from "#lib/shared/terminal/location.helper";
import {
  environmentText,
  publicEnvironment,
} from "#terminal/helpers/environment.helper";
import {
  helpText,
  likesText,
  localFile,
  textFile,
  visitsText,
} from "#terminal/helpers/files.helper";

import { queryTerminalDocument } from "./document.service";

export const queryShellSettings = async () => {
  const site = await queryConfig(SITE);
  return {
    author: site.name,
    readme: [site.role, site.introduction].filter(Boolean).join("\n\n"),
    title: site.title,
  };
};

export const readFile = async (path: string, admin: boolean) => {
  switch (path) {
    case paths.preferences:
    case paths.newNote:
      return localFile(path);
    case paths.help:
      return textFile(path, helpText);
    case paths.readme:
    case paths.env: {
      const { author, title, readme } = await queryShellSettings();
      return path === paths.readme
        ? { ...textFile(path, readme), author }
        : textFile(
            path,
            environmentText(publicEnvironment(author, admin, title)),
          );
    }
    case paths.likes:
      return textFile(path, likesText(await queryConfig(LIKES)));
    case paths.views:
      return textFile(path, visitsText(await queryConfig(VISITS)));
  }

  return readPublishedFile(path);
};

export const readPublishedFile = async (path: string) => {
  switch (`/${path}`) {
    case ROUTES.LLMS:
      return textFile(path, await queryLlms());
    case ROUTES.RSS:
      return textFile(path, await queryFeed());
    case ROUTES.ROBOTS:
      return textFile(path, resolveRobots(robots));
    case ROUTES.SITEMAP:
      return textFile(path, resolveSitemap(await querySitemap()));
    case ROUTES.FAVICON:
      return textFile(
        path,
        await readText(join(process.cwd(), "public/favicon.svg"), "utf8"),
      );
  }
  return (
    (await queryTerminalDocument(path)) ??
    textFile(path, "File no longer available.", "document.md")
  );
};
