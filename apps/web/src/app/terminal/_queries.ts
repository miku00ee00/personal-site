import "server-only";
import { readFile as readText } from "node:fs/promises";

import * as Effect from "effect/Effect";
import { cacheLife, cacheTag } from "next/cache";
import {
  resolveRobots,
  resolveSitemap,
} from "next/dist/build/webpack/loaders/metadata/resolve-route-data";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";

import { isAuthed } from "#/services/auth/session.service";
import { queryConfig } from "#/services/config.service";
import { getSite, getFeed, getLlms, getSitemap } from "#app/_queries";
import { runApp } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import { LIKES, VISITS } from "#modules/config";
import { REPOSITORY_URL, ROUTES } from "#modules/routes/routes.const";
import { robots } from "#modules/routes/site-metadata.helper";
import {
  paths,
  resolveFile,
  type Resource,
  type DocumentResource,
} from "#modules/routes/terminal/location.helper";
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
import { queryDirectory } from "#terminal/services/directory.service";
import { queryTerminalDocument } from "#terminal/services/document.service";

export const getAuthStatus = cache(() => isAuthed.pipe(runApp));

export const getDirectory = async () => {
  "use cache";
  // Counter snapshots age with the directory. The client refreshes them separately.
  cacheLife({ revalidate: 10 * 60 });
  cacheTag(CACHE_TAGS.posts, CACHE_TAGS.thoughts);
  return queryDirectory.pipe(runApp);
};

const getDocument = async (type: DocumentResource["type"], id: string) => {
  "use cache";
  cacheTag(type === "post" ? CACHE_TAGS.post(id) : CACHE_TAGS.thoughts);
  return queryTerminalDocument({ type, id }).pipe(runApp);
};

const getCounter = async (key: typeof LIKES | typeof VISITS) => {
  "use cache";
  cacheTag(CACHE_TAGS.config(key));
  return queryConfig(key).pipe(runApp);
};

export const queryShellSettings = Effect.gen(function* () {
  const site = yield* Effect.promise(() => getSite());
  return {
    author: site.name,
    readme: [site.role, site.introduction].filter(Boolean).join("\n\n"),
    title: site.title,
  };
});

export const readFile = Effect.fn(function* (path: string) {
  const resource = resolveFile(path);
  if (!resource) notFound();
  if (resource.type === "local") return localFile(resource.path);
  if (resource.type !== "virtual")
    return (
      (yield* readPublishedFile(path, resource)) ??
      textFile(path, "File no longer available.", "document.md")
    );
  switch (resource.path) {
    case paths.repository:
      return textFile(path, REPOSITORY_URL);
    case paths.help:
      return textFile(path, helpText);
    case paths.readme:
    case paths.env: {
      const { author, title, readme } = yield* queryShellSettings;
      if (path === paths.readme) return { ...textFile(path, readme), author };
      const authenticated = yield* Effect.promise(() => getAuthStatus());
      return textFile(
        path,
        environmentText(publicEnvironment(author, authenticated, title)),
      );
    }
    case paths.likes:
      return textFile(
        path,
        likesText(yield* Effect.promise(() => getCounter(LIKES))),
      );
    case paths.views:
      return textFile(
        path,
        visitsText(yield* Effect.promise(() => getCounter(VISITS))),
      );
  }
});

export const readPublishedFile = Effect.fn(function* (
  path: string,
  resource: Resource | undefined = resolveFile(path),
) {
  if (resource?.type === "public") {
    switch (resource.href) {
      case ROUTES.LLMS:
        return textFile(path, yield* Effect.promise(() => getLlms()));
      case ROUTES.RSS:
        return textFile(path, yield* Effect.promise(() => getFeed()));
      case ROUTES.ROBOTS:
        return textFile(path, resolveRobots(robots));
      case ROUTES.SITEMAP:
        return textFile(
          path,
          resolveSitemap(yield* Effect.promise(() => getSitemap())),
        );
      case ROUTES.FAVICON:
        return textFile(
          path,
          yield* Effect.tryPromise(() =>
            readText("public/favicon.svg", "utf8"),
          ),
        );
    }
  }
  if (
    !resource ||
    !("id" in resource) ||
    !z.uuid().safeParse(resource.id).success
  )
    return null;
  return yield* Effect.promise(() =>
    getDocument(resource.type, resource.id.toLowerCase()),
  );
});
