"use client";
import * as stylex from "@stylexjs/stylex";
import { Save } from "lucide-react";

import { Button } from "#site/components/ui/button.component";
import { color } from "#site/design/tokens/color.stylex";
import { media, space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { Loading } from "../../loading.component";
import { VisibilityControl } from "../visibility-control.component";
import { BlockEditor } from "./block-editor/block-editor.component";
import { CloseButton } from "./close-button.component";
import type { useContentEditor } from "./content-editor.hook";
import { PublishTime } from "./publish-time.component";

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

export function ContentEditor({
  title,
  editor,
  onClose,
  scrollStyle,
  fixedStyle,
  loadingStyle,
}: Readonly<{
  title: string;
  editor: ReturnType<typeof useContentEditor>;
  onClose: () => void;
  scrollStyle?: stylex.StyleXStyles;
  fixedStyle?: stylex.StyleXStyles;
  loadingStyle?: stylex.StyleXStyles;
}>) {
  return (
    <section {...stylex.props(styles.editor)} aria-label="Content editor">
      <header {...stylex.props(styles.header, fixedStyle)}>
        <h2 {...stylex.props(styles.title)}>{title}</h2>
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
      <div {...stylex.props(styles.scroll, scrollStyle)}>
        {editor.state.type === "loading" && <Loading xstyle={loadingStyle} />}
        {editor.state.type === "error" && (
          <div role="alert">
            <p>{editor.state.message}</p>
            <Button onClick={editor.retry}>Retry</Button>
          </div>
        )}
        {editor.state.type === "ready" && (
          <div ref={editor.fields} {...stylex.props(styles.fields, fixedStyle)}>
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
