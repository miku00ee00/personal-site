import * as stylex from "@stylexjs/stylex";

import { queryPost, savePost } from "#lib/server/actions/post.actions";
import type { PostInput } from "#lib/shared/content/post.schema";

import ContentEditor from "../../_components/content/content-editor.component";
import {
  useContentEditor,
  type EditorProps,
} from "../../_components/content/content-editor.hook";
const styles = stylex.create({
  scroll: {
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    flexBasis: "0%",
  },
  fixed: { flexShrink: 0 },
  loading: { minHeight: 0 },
});
const createPostDraft = (): PostInput => ({
  content: [
    { type: "heading", props: { level: 1 }, content: "" },
    { type: "paragraph", content: "" },
  ],
  status: "hide",
  published_at: new Date().toISOString(),
});
export default function PostEditor({ id, onClose }: EditorProps) {
  const editor = useContentEditor({
    id,
    create: createPostDraft,
    query: queryPost,
    save: savePost,
    onSaved: onClose,
  });
  return (
    <ContentEditor
      title={id ? "Edit Post" : "New Post"}
      editor={editor}
      onClose={onClose}
      scrollStyle={styles.scroll}
      fixedStyle={styles.fixed}
      loadingStyle={styles.loading}
    />
  );
}
