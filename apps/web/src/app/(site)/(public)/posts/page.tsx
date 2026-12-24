import { Suspense } from "react";

import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { pageAlternates } from "#lib/shared/routes/site-metadata.helper";

import { RoutePending } from "../_components/layout/route-ready.component";
import { PostsIndex } from "./_components/posts-index.component";
export const metadata = {
  title: "Posts",
  description: defaultDictionary.meta.postsDescription,
  alternates: pageAlternates(ROUTES.POSTS),
};
export default function Page() {
  return (
    <Suspense fallback={<RoutePending />}>
      <PostsIndex />
    </Suspense>
  );
}
