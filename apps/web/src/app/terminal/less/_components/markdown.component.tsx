import * as stylex from "@stylexjs/stylex";

import type { MarkdownBlock } from "#lib/server/content/terminal-markdown.helper";
import { common } from "#terminal/design/common.style";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

import { InlineImage } from "./inline-image.component";

const styles = stylex.create({
  paragraph: { marginBottom: "0.75em" },
  list: { "::first-letter": { color: ansi.blue } },
  adjacent: { marginBottom: 0 },
  link: { color: ansi.blue },
  code: { color: ansi.green },
  quote: { color: ansi.yellow },
});

export const Markdown = ({
  blocks,
}: Readonly<{ blocks: readonly MarkdownBlock[] }>) =>
  blocks.map(({ id, kind, text, image }, index) =>
    image ? (
      <InlineImage key={id} {...image} fallback={text} />
    ) : (
      <p
        {...stylex.props(
          styles.paragraph,
          kind === "heading" ? common.heading : kind && styles[kind],
          kind === "list" &&
            blocks[index + 1]?.kind === "list" &&
            styles.adjacent,
        )}
        key={id}
      >
        {text}
      </p>
    ),
  );
