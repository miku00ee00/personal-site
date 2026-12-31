import "server-only";
import * as stylex from "@stylexjs/stylex";

import { runApp } from "#modules/app.layer";
import type { BlockDocument } from "#modules/content/document.schema";
import { renderDocument } from "#site/services/content/document-render.service";

import { CodeControls } from "./code-controls.component";
import { blocknoteStyles } from "./document.style";

import "./document-view.css";

const getDocumentHtml = async (content: BlockDocument) => {
  "use cache";
  return renderDocument(content).pipe(runApp);
};

export async function DocumentView(
  props: Readonly<{ html: string } | { content: BlockDocument }>,
) {
  const html =
    "html" in props ? props.html : await getDocumentHtml(props.content);
  const body = (
    <div className="bn-editor" dangerouslySetInnerHTML={{ __html: html }} />
  );
  return (
    <div
      data-cms-blocknote
      data-readonly
      {...stylex.props(blocknoteStyles.root, blocknoteStyles.readonly)}
    >
      {html.includes("data-code-surface=") ? (
        <CodeControls>{body}</CodeControls>
      ) : (
        <div className="bn-container">{body}</div>
      )}
    </div>
  );
}
