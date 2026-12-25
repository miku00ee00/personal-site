import "server-only";
import { queryConfig } from "#lib/server/config/config.service";
import { LIKES, SITE, VISITS } from "#lib/shared/config";
import { paths, publicFiles } from "#lib/shared/terminal/location.helper";
import {
  environmentText,
  publicEnvironment,
} from "#terminal/helpers/environment.helper";
import {
  helpFile,
  likesFile,
  localFile,
  textFile,
  visitsFile,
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
      return helpFile;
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
      return likesFile(await queryConfig(LIKES));
    case paths.views:
      return visitsFile(await queryConfig(VISITS));
  }

  const href = publicFiles.find((url) => url.slice(1) === path);
  if (href) return { kind: "public" as const, key: path, name: path, href };
  return (
    (await queryTerminalDocument(path)) ??
    textFile(path, "File no longer available.", "document.md")
  );
};
