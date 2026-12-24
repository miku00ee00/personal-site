import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

import type { MarkdownBlock } from "#lib/server/content/terminal-markdown.helper";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

import { common } from "../../_design/common.style";

const styles = stylex.create({
  paragraph: { marginBottom: "0.75em" },
  list: { "::first-letter": { color: ansi.blue } },
  adjacent: { marginBottom: 0 },
  image: {
    display: "block",
    maxWidth: "100%",
    height: "auto",
    maxHeight: "70cqh",
    objectFit: "contain",
    objectPosition: "left",
  },
  link: { color: ansi.blue },
  code: { color: ansi.green },
  quote: { color: ansi.yellow },
});

export const InlineImage = ({
  url,
  alt,
  fallback,
}: Readonly<{ url: string; alt: string; fallback: string }>) => {
  const [failed, setFailed] = useState(false);
  if (failed)
    return <p {...stylex.props(common.dim, styles.paragraph)}>{fallback}</p>;
  return (
    <figure {...stylex.props(styles.paragraph)}>
      {/* Intrinsic dimensions are unknown for authored external images. */}
      {/* oxlint-disable-next-line nextjs/no-img-element */}
      <img
        {...stylex.props(styles.image)}
        src={url}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
      <figcaption {...stylex.props(styles.link)}>![{alt}]</figcaption>
    </figure>
  );
};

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
