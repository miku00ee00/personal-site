import * as stylex from "@stylexjs/stylex";
import { LoaderCircle } from "lucide-react";
import type { ComponentPropsWithRef } from "react";

import { color } from "#site/design/tokens/color.stylex";
import { shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { Magnetic } from "./magnetic.component";

const spin = stylex.keyframes({
  to: {
    rotate: "360deg",
  },
});
const styles = stylex.create({
  primary: {
    color: { default: color.accentText, ":hover": color.accentHover },
  },
  secondary: { color: { default: color.text, ":hover": color.accentText } },
  ghost: { color: { default: color.secondary, ":hover": color.accentText } },
  danger: { color: color.dangerText },
  sm: {
    "--button-height": "32px",
    paddingLeft: space.sm,
    paddingRight: space.sm,
    fontSize: font.small,
  },
  md: {
    "--button-height": "40px",
    paddingLeft: space.md,
    paddingRight: space.md,
    fontSize: font.control,
  },
  lg: {
    "--button-height": "48px",
    paddingLeft: "20px",
    paddingRight: "20px",
    fontSize: font.bodySize,
  },
  button: {
    display: "inline-flex",
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    height: "var(--button-height)",
    borderRadius: shape.pill,
    borderWidth: 0,
    backgroundColor: "transparent",
    cursor: "pointer",
    outlineOffset: "4px",
    fontWeight: font.medium,
    lineHeight: 1.5,
    transitionProperty:
      "color, background-color, border-color, text-decoration-color",
    transitionDuration: motionToken.fast,
    transitionTimingFunction: "ease",
    pointerEvents: {
      default: null,
      ":disabled": "none",
    },
    opacity: {
      default: null,
      ":disabled": 0.5,
    },
  },
  icon: {
    width: space.md,
    height: space.md,
    animationName: spin,
    animationDuration: "1s",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
  },
});
const variants = {
  primary: styles.primary,
  secondary: styles.secondary,
  ghost: styles.ghost,
  danger: styles.danger,
} as const;
const sizes = {
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
} as const;
export interface ButtonProps extends ComponentPropsWithRef<"button"> {
  xstyle?: stylex.StyleXStyles;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
  magnetic?: boolean;
}
export default function Button({
  children,
  xstyle,
  variant = "primary",
  size = "md",
  loading = false,
  magnetic = true,
  disabled,
  ...props
}: ButtonProps) {
  const content = (
    <>
      {loading && (
        <LoaderCircle aria-hidden="true" {...stylex.props(styles.icon)} />
      )}
      {children}
    </>
  );
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...stylex.props([styles.button, variants[variant], sizes[size], xstyle])}
    >
      {magnetic ? <Magnetic compact>{content}</Magnetic> : content}
    </button>
  );
}
