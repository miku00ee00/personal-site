import { io } from "next/cache";

import { ContentEditor } from "#dashboard/components/content/editor/content-editor.component";
import { ROUTES } from "#modules/routes/routes.const";

import { saveThought } from "../_actions/thought.actions";

export const metadata = { title: "New Thought" };

export default async function Page() {
  await io();
  return (
    <ContentEditor
      title={metadata.title}
      listHref={ROUTES.DASHBOARD.THOUGHTS}
      saveAction={saveThought}
      initial={{
        content: [],
        status: "hide",
        published_at: new Date().toISOString(),
      }}
    />
  );
}
