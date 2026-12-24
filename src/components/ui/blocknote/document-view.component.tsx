import "server-only";
import * as stylex from "@stylexjs/stylex";

import { CodeControls } from "./code-controls.component";
import { blocknoteStyles } from "./document.style";

import "./document-view.css";

export default function DocumentView({ html }: Readonly<{ html: string }>) {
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
