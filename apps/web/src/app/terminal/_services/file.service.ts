import "server-only";
import { readFile as readText } from "node:fs/promises";
import { join } from "node:path";

import {
  resolveRobots,
  resolveSitemap,
} from "next/dist/build/webpack/loaders/metadata/resolve-route-data";
import { notFound } from "next/navigation";

import { LIKES, SITE, VISITS } from "#modules/config";
import { queryConfig } from "#modules/config/config.service";
import {
  queryFeed,
  queryLlms,
  querySitemap,
} from "#modules/content/public-files.service";
import { ROUTES } from "#modules/routes/routes.const";
import { robots } from "#modules/routes/site-metadata.helper";
import { paths, resolveFile } from "#modules/routes/terminal/location.helper";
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

export const readFile = async (path: string, authenticated: boolean) => {
  const resource = resolveFile(path);
  if (!resource) notFound();
  if (resource.type === "local") return localFile(resource.path);
  if (resource.type !== "virtual") return readPublishedFile(path, resource);
  switch (resource.path) {
    case paths.help:
      return textFile(path, helpText);
    case paths.readme:
    case paths.env: {
      const { author, title, readme } = await queryShellSettings();
      return path === paths.readme
        ? { ...textFile(path, readme), author }
        : textFile(
            path,
            environmentText(publicEnvironment(author, authenticated, title)),
          );
    }
    case paths.likes:
      return textFile(path, likesText(await queryConfig(LIKES)));
    case paths.views:
      return textFile(path, visitsText(await queryConfig(VISITS)));
  }
};

export const readPublishedFile = async (
  path: string,
  resource = resolveFile(path),
) => {
  if (resource?.type === "public") {
    switch (resource.href) {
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
  }
  const document =
    resource && "id" in resource ? await queryTerminalDocument(resource) : null;
  return document ?? textFile(path, "File no longer available.", "document.md");
};
