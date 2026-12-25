"use client";

import * as stylex from "@stylexjs/stylex";
import { useState } from "react";

import { common } from "#terminal/design/common.style";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

const styles = stylex.create({
  paragraph: { marginBottom: "0.75em" },
  image: {
    display: "block",
    maxWidth: "100%",
    height: "auto",
    maxHeight: "70cqh",
    objectFit: "contain",
    objectPosition: "left",
  },
  link: { color: ansi.blue },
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
