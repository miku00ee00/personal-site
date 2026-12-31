import { ContentEditor } from "#dashboard/components/content/editor/content-editor.component";
import {
  useContentEditor,
  type EditorProps,
} from "#dashboard/components/content/editor/content-editor.hook";
import type { ContentInput } from "#modules/content/content.schema";

import { queryThought, saveThought } from "../_actions/thought.actions";

const createThoughtDraft = (): ContentInput => ({
  content: [],
  status: "hide",
  published_at: new Date().toISOString(),
});
export default function ThoughtEditor({ id, onClose }: EditorProps) {
  const editor = useContentEditor({
    id,
    create: createThoughtDraft,
    query: queryThought,
    save: saveThought,
    onSaved: onClose,
  });
  return (
    <ContentEditor
      title={id ? "Edit Thought" : "New Thought"}
      editor={editor}
      onClose={onClose}
    />
  );
}
