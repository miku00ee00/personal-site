"use client";

import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

import { imageRatio } from "#modules/content/image.helper";
import { common } from "#terminal/design/common.style";
import { ansi } from "#terminal/design/tokens/terminal.stylex";
import type { MarkdownBlock } from "#terminal/helpers/markdown.helper";

const styles = stylex.create({
  paragraph: { marginBottom: "0.75em" },
  frame: (width: string, ratio: string) => ({
    width,
    aspectRatio: ratio,
    maxWidth: "100%",
    maxHeight: "70cqh",
    overflow: "auto",
  }),
  image: {
    display: "block",
    width: "100%",
    height: "100%",
    objectFit: "contain",
    objectPosition: "left",
  },
  link: { color: ansi.blue },
});

export const InlineImage = ({
  url,
  alt,
  width,
  height,
  fallback,
}: Readonly<NonNullable<MarkdownBlock["image"]> & { fallback: string }>) => {
  const [failed, setFailed] = useState(false);
  return (
    <figure {...stylex.props(styles.paragraph)}>
      <div
        {...stylex.props(
          styles.frame(
            width ? `${width}px` : "100%",
            imageRatio(width, height),
          ),
        )}
      >
        {failed ? (
          <span {...stylex.props(common.dim)}>{fallback}</span>
        ) : (
          /* oxlint-disable-next-line nextjs/no-img-element -- Authored images can use any public host. */
          <img
            {...stylex.props(styles.image)}
            src={url}
            alt={alt}
            width={width}
            height={height}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <figcaption {...stylex.props(styles.link)}>![{alt}]</figcaption>
    </figure>
  );
};
