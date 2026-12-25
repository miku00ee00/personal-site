import * as stylex from "@stylexjs/stylex";

import { birdIcons } from "#lib/shared/routes/site-metadata.helper";
import { NestBird } from "#site/components/ui/nest-bird.component";
import { color } from "#site/design/tokens/color.stylex";
import { space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

export const metadata = { title: "404", icons: birdIcons("sleeping") };

const styles = stylex.create({
  page: {
    display: "grid",
    placeItems: "center",
    minHeight: "100svh",
    backgroundImage: `radial-gradient(ellipse min(45vw, 220px) 175px, ${color.warmWash}, transparent), radial-gradient(${color.texture} 0.6px, transparent 0.6px)`,
    backgroundSize: "auto, 5px 5px",
  },
  code: {
    display: "flex",
    alignItems: "center",
    gap: space.xs,
    fontFamily: font.display,
    fontSize: "clamp(72px, min(26vw, 40svh), 148px)",
    lineHeight: 1,
  },
  bird: { height: "0.64em", translate: "0 0.14em" },
});

export default function NotFound() {
  return (
    <main {...stylex.props(styles.page)}>
      <h1 aria-label="404" {...stylex.props(styles.code)}>
        4<NestBird awake={false} xstyle={styles.bird} />4
      </h1>
    </main>
  );
}
