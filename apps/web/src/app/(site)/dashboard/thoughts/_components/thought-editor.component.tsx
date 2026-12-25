import { queryThought, saveThought } from "#lib/server/actions/thought.actions";
import type { ThoughtInput } from "#lib/shared/content/thought.schema";

import ContentEditor from "../../_components/content/content-editor.component";
import {
  useContentEditor,
  type EditorProps,
} from "../../_components/content/content-editor.hook";

const createThoughtDraft = (): ThoughtInput => ({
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
