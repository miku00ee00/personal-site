import { ROUTES } from "#lib/shared/routes/routes.const";
import { siteUrl } from "#lib/shared/routes/site-metadata.helper";

import { querySiteSummary } from "../_lib/site.service";

export async function GET(): Promise<Response> {
  const meta = await querySiteSummary();
  const index = [
    `# ${meta.title}`,
    "",
    `> ${meta.publicDescription}`,
    "",
    "## Reading",
    "",
    `- [Posts](${siteUrl(ROUTES.POSTS)}): Essays on technology and everyday life, arranged by publication year.`,
    `- [Thoughts](${siteUrl(ROUTES.THOUGHTS)}): A journal of short observations and everyday moments, newest first.`,
    `- [RSS](${siteUrl(ROUTES.RSS)}): All public posts with excerpts and publication dates.`,
    "",
  ].join("\n");
  return new Response(index, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
