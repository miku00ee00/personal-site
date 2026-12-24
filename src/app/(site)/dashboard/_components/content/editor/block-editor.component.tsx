"use client";
import { combineByGroup } from "@blocknote/core";
import {
  SyntaxHighlightingExtension,
  filterSuggestionItems,
  insertOrUpdateBlockForSlashMenu,
} from "@blocknote/core/extensions";
import { en } from "@blocknote/core/locales";
import { BlockNoteView } from "@blocknote/mantine";
import {
  useCreateBlockNote,
  type DefaultReactSuggestionItem,
  SuggestionMenuController,
  SideMenuController,
  getDefaultReactSlashMenuItems,
} from "@blocknote/react";
import {
  insertColumnList,
  multiColumnDropCursor,
  locales as columnLocales,
} from "@blocknote/xl-multi-column";
import * as stylex from "@stylexjs/stylex";
import { Columns3 } from "lucide-react";
import { toast } from "sonner";

import { uploadFile } from "#lib/client/files/file-transfer.browser";
import { migrateMediaRows } from "#lib/shared/content/document.helper";
import type { BlockDocument } from "#lib/shared/content/document.schema";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { blocknoteStyles } from "#site/components/ui/blocknote/document.style";
import { useResolvedTheme } from "#site/design/theme/theme.hook";

import { getCodeHighlighter } from "./code-highlight.browser";
import { ColumnSideMenu } from "./column-settings.component";
import { editableCmsSchema } from "./custom-blocks.schema";
import { EditorTools } from "./editor-tools.component";

import "@blocknote/mantine/style.css";
import "#site/components/ui/blocknote/document.css";
import "./block-editor.css";

export default function BlockEditor({
  initialContent,
  editable,
  onChange,
  onUploadChange,
}: Readonly<{
  initialContent: BlockDocument;
  editable: boolean;
  onChange: (content: BlockDocument) => void;
  onUploadChange: (change: number) => void;
}>) {
  const theme = useResolvedTheme();
  const editor = useCreateBlockNote({
    schema: editableCmsSchema,
    extensions: [
      SyntaxHighlightingExtension({ createHighlighter: getCodeHighlighter }),
    ],
    dropCursor: multiColumnDropCursor,
    dictionary: { ...en, multi_column: columnLocales.en },
    initialContent: initialContent.length
      ? editable
        ? migrateMediaRows(initialContent)
        : initialContent
      : undefined,
    uploadFile: async (file) => {
      onUploadChange(1);
      try {
        return await uploadFile(file);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Upload failed.");
        throw error;
      } finally {
        onUploadChange(-1);
      }
    },
  });
  const columnItems: DefaultReactSuggestionItem[] = [
    {
      title: copy.columns.insert,
      subtext: copy.columns.insertHint,
      group: "Basic blocks",
      aliases: ["columns", "two columns", "three columns", "layout"],
      icon: <Columns3 size={18} />,
      onItemClick: () => insertColumnList(editor, 2),
    },
  ];
  const linkCardItem: DefaultReactSuggestionItem = {
    title: copy.linkCard,
    subtext: copy.linkCardHint,
    group: "Media",
    aliases: ["bookmark", "url"],
    onItemClick: () => {
      insertOrUpdateBlockForSlashMenu(editor, {
        type: "linkCard",
        props: { url: "" },
      });
    },
  };
  return (
    <div data-cms-blocknote {...stylex.props(blocknoteStyles.root)}>
      <BlockNoteView
        editor={editor}
        theme={theme}
        editable={editable}
        onChange={editable ? () => onChange(editor.document) : undefined}
        formattingToolbar={editable}
        linkToolbar={editable}
        slashMenu={false}
        sideMenu={false}
        filePanel={editable}
        tableHandles={editable}
      >
        {editable && (
          <>
            <SideMenuController sideMenu={ColumnSideMenu} />
            <EditorTools editor={editor} />
            <SuggestionMenuController
              triggerCharacter="/"
              getItems={async (query) =>
                filterSuggestionItems(
                  combineByGroup<DefaultReactSuggestionItem>(
                    getDefaultReactSlashMenuItems(editor),
                    columnItems,
                    [linkCardItem],
                  ),
                  query,
                )
              }
            />
          </>
        )}
      </BlockNoteView>
    </div>
  );
}

const copy = defaultDictionary.editor;
