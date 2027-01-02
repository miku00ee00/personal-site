import * as stylex from "@stylexjs/stylex";

import { useRequiredContext } from "#hooks/required-context.hook";
import { SiteContext } from "#site/components/site-context.const";
import { Magnetic } from "#site/components/ui/magnetic.component";
import { SocialIcon } from "#site/components/ui/social-icon.component";
import { color } from "#site/design/tokens/color.stylex";
import { shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";

import { foundation } from "../../_design/foundation.style";
import { deskMedia } from "../../_design/layout.stylex";

const styles = stylex.create({
  root: {
    display: "flex",
    justifyContent: "center",
    gap: space.md,
    marginTop: { default: space.md, [deskMedia.narrowShort]: 0 },
  },
  link: {
    display: "grid",
    borderWidth: 0,
    borderStyle: "solid",
    backgroundColor: "transparent",
    padding: 0,
    cursor: { default: "pointer", ":disabled": "default" },
    placeItems: "center",
    width: shape.touch,
    height: shape.touch,
    borderRadius: shape.round,
    color: {
      default: color.text,
      ":hover": color.accent,
      ":focus-visible": color.accent,
    },
    transition: `color ${motionToken.normal} ease`,
  },
});
export function SocialLinks() {
  const { links } = useRequiredContext(SiteContext);
  return (
    <div
      data-social-links=""
      {...stylex.props(styles.root)}
      aria-label="Elsewhere"
    >
      {(["github", "email", "x", "bilibili"] as const).map((kind) => {
        const href = links[kind];
        const label = {
          github: "GitHub",
          email: "Email",
          x: "X",
          bilibili: "Bilibili",
        }[kind];
        const icon = <SocialIcon kind={kind} />;
        return href ? (
          <a
            key={kind}
            href={href}
            aria-label={label}
            {...stylex.props(styles.link, foundation.focus)}
          >
            <Magnetic>{icon}</Magnetic>
          </a>
        ) : (
          <button
            key={kind}
            type="button"
            aria-disabled="true"
            aria-label={`${label} — coming soon`}
            title={`${label} — coming soon`}
            {...stylex.props(styles.link)}
          >
            <Magnetic>{icon}</Magnetic>
          </button>
        );
      })}
    </div>
  );
}
