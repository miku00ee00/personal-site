import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { siteUrl } from "#lib/shared/routes/site-metadata.helper";

export function GET(): Response {
  const { meta } = defaultDictionary;
  const index = [
    `# ${meta.siteTitle}`,
    "",
    `> ${meta.publicDescription}`,
    "",
    "## Reading",
    "",
    `- [Posts](${siteUrl(ROUTES.POSTS)}): ${meta.postsDescription}`,
    `- [Thoughts](${siteUrl(ROUTES.THOUGHTS)}): ${meta.thoughtsDescription}`,
    `- [RSS](${siteUrl("/rss.xml")}): The 20 most recent public posts, with excerpts and publication dates.`,
    "",
  ].join("\n");
  return new Response(index, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
