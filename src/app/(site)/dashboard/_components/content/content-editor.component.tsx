"use client";
import * as stylex from "@stylexjs/stylex";
import { Save } from "lucide-react";

import type { ContentKind } from "#lib/shared/content/content.schema";
import Button from "#site/components/ui/button.component";
import { color } from "#site/design/tokens/color.stylex";
import { media, space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import Loading from "../loading.component";
import CloseButton from "./close-button.component";
import { useContentEditor } from "./content-editor.hook";
import { contentLabels } from "./content.const";
import BlockEditor from "./editor/block-editor.component";
import PublishTime from "./publish-time.component";
import { VisibilityControl } from "./visibility-control.component";

const styles = stylex.create({
  title: {
    fontSize: font.large,
    fontWeight: font.semibold,
    color: color.text,
    overflowWrap: "anywhere",
  },
  editor: {
    width: "100%",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    backgroundColor: color.surface,
    color: color.text,
    minHeight: 0,
  },
  header: {
    display: { default: "flex", [media.phone]: "grid" },
    gridTemplateColumns: "1fr auto auto",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    padding: space.md,
    gap: space.sm,
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: color.line,
  },
  scroll: {
    overflowY: "auto",
    flexGrow: 1,
    padding: "4px",
  },
  postScroll: {
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    flexBasis: "0%",
  },
  fixed: { flexShrink: 0 },
  loading: { minHeight: 0 },
  fields: {
    display: "flex",
    flexDirection: "column",
    gap: space.md,
    width: "100%",
  },
  toolbar: {
    display: { default: "flex", [media.phone]: "contents" },
    alignItems: "center",
    justifyContent: "flex-end",
    gap: space.md,
    flexWrap: "wrap",
  },
  metadata: {
    display: "flex",
    alignItems: "center",
    gap: space.md,
    flexWrap: "wrap",
    justifyContent: {
      default: "flex-end",
      [media.phone]: "space-between",
    },
    gridColumnStart: "1",
    gridColumnEnd: "-1",
    gridRowStart: "2",
  },
  save: { gridColumnStart: "2", gridRowStart: "1" },
  close: { gridColumnStart: "3", gridRowStart: "1" },
  error: { color: color.dangerText },
});

export default function ContentEditor({
  kind,
  id,
  onClose,
  onSaved,
}: Readonly<{
  kind: ContentKind;
  id?: string;
  onClose: () => void;
  onSaved: () => void;
}>) {
  const editor = useContentEditor(kind, id, onSaved);
  return (
    <section {...stylex.props(styles.editor)} aria-label="Content editor">
      <header
        {...stylex.props(styles.header, kind === "posts" && styles.fixed)}
      >
        <h2 {...stylex.props(styles.title)}>
          {id ? "Edit" : "New"} {contentLabels[kind].singular}
        </h2>
        <div {...stylex.props(styles.toolbar)}>
          {editor.state.type === "ready" && (
            <div {...stylex.props(styles.metadata)}>
              <PublishTime
                value={editor.state.form.published_at}
                onChange={(published_at) => editor.update({ published_at })}
              />
              <VisibilityControl
                value={editor.state.form.status}
                onChange={(status) => editor.update({ status })}
              />
            </div>
          )}

          <Button
            xstyle={styles.save}
            onClick={editor.save}
            loading={editor.pending}
            disabled={editor.state.type !== "ready" || editor.uploads > 0}
          >
            <Save size={17} aria-hidden />
            {editor.uploads ? "Uploading…" : "Save"}
          </Button>
          <CloseButton
            xstyle={styles.close}
            aria-label="Close editor"
            onClick={onClose}
            disabled={editor.pending || editor.uploads > 0}
          />
        </div>
      </header>
      <div
        {...stylex.props(styles.scroll, kind === "posts" && styles.postScroll)}
      >
        {editor.state.type === "loading" && (
          <Loading xstyle={kind === "posts" && styles.loading} />
        )}
        {editor.state.type === "error" && (
          <div role="alert">
            <p>{editor.state.message}</p>
            <Button onClick={editor.retry}>Retry</Button>
          </div>
        )}
        {editor.state.type === "ready" && (
          <div
            {...stylex.props(styles.fields, kind === "posts" && styles.fixed)}
          >
            {editor.error && (
              <p role="alert" {...stylex.props(styles.error)}>
                {editor.error}
              </p>
            )}
            <BlockEditor
              initialContent={editor.state.form.content}
              editable={!editor.pending}
              onChange={(content) => editor.update({ content })}
              onUploadChange={editor.changeUploads}
            />
          </div>
        )}
      </div>
    </section>
  );
}
