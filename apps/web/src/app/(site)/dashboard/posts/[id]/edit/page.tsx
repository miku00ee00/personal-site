import { notFound } from "next/navigation";

import { ContentEditor } from "#dashboard/components/content/editor/content-editor.component";
import { queryContent } from "#dashboard/services/content.service";
import { posts } from "#db/db.table";
import { runApp } from "#modules/app.layer";
import { ROUTES } from "#modules/routes/routes.const";

import { savePost } from "../../_actions/post.actions";

export const metadata = { title: "Edit Post" };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const initial = await queryContent(posts, id).pipe(runApp);
  if (!initial) notFound();
  return (
    <ContentEditor
      title={metadata.title}
      listHref={ROUTES.DASHBOARD.POSTS}
      saveAction={savePost}
      initial={initial}
    />
  );
}
