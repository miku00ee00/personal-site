"use client";

import * as stylex from "@stylexjs/stylex";
import { RotateCcw } from "lucide-react";
import { useTransition } from "react";

import { Button } from "#site/components/ui/button.component";
import { NestBird } from "#site/components/ui/nest-bird.component";
import { color } from "#site/design/tokens/color.stylex";
import { shape, space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { contentStyles } from "./_components/layout/public-content.style";

const styles = stylex.create({
  page: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: `calc(100svh - ${shape.header})`,
    paddingBottom: { default: shape.header, "@media (max-height: 540px)": 0 },
    textAlign: "center",
    backgroundImage: `radial-gradient(ellipse 215px 170px at 50% calc(50% - 100px), ${color.warmWash}, transparent)`,
  },
  bird: { height: "clamp(60px, 9vw, 92px)", marginBottom: space.lg },
  title: {
    fontSize: "clamp(32px, 5vw, 48px)",
    marginBottom: space.sm,
    letterSpacing: "-0.035em",
  },
  retry: { fontFamily: font.mono },
});

export default function ContentError({
  retry,
}: Readonly<{ retry: () => void }>) {
  const [pending, startTransition] = useTransition();
  return (
    <section {...stylex.props(styles.page)}>
      <NestBird awake={pending} xstyle={styles.bird} />
      <h1 tabIndex={-1} {...stylex.props(contentStyles.title, styles.title)}>
        Page unavailable
      </h1>
      <Button
        variant="secondary"
        xstyle={styles.retry}
        onClick={() => startTransition(retry)}
        loading={pending}
      >
        {!pending && <RotateCcw size={16} aria-hidden="true" />}
        {pending ? "Retrying…" : "Try again"}
      </Button>
    </section>
  );
}
