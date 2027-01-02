import { io } from "next/cache";

import { ContentEditor } from "#dashboard/components/content/editor/content-editor.component";
import { ROUTES } from "#modules/routes/routes.const";

import { savePost } from "../_actions/post.actions";

export const metadata = { title: "New Post" };

export default async function Page() {
  await io();
  return (
    <ContentEditor
      title={metadata.title}
      listHref={ROUTES.DASHBOARD.POSTS}
      saveAction={savePost}
      initial={{
        content: [
          { type: "heading", props: { level: 1 }, content: "" },
          { type: "paragraph", content: "" },
        ],
        status: "hide",
        published_at: new Date().toISOString(),
      }}
    />
  );
}
