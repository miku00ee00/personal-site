"use client";

import * as stylex from "@stylexjs/stylex";
import { Toaster } from "sonner";

import { useResolvedTheme } from "#site/design/theme/theme.hook";
import { color } from "#site/design/tokens/color.stylex";
import { layer, space } from "#site/design/tokens/layout.stylex";
import { shadow } from "#site/design/tokens/shadow.stylex";
import { font } from "#site/design/tokens/typography.stylex";

export default function ToastProvider() {
  const theme = useResolvedTheme();
  return (
    <Toaster
      theme={theme}
      position="top-right"
      offset={16}
      mobileOffset={16}
      style={{ zIndex: layer.toast }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: stylex.props(styles.toast).className,
          content: stylex.props(styles.content).className,
          description: stylex.props(styles.description).className,
          error: stylex.props(styles.error).className,
        },
      }}
    />
  );
}

const styles = stylex.create({
  toast: {
    display: "flex",
    alignItems: "center",
    gap: space.xs,
    paddingBlock: "10px",
    paddingInline: space.sm,
    borderRadius: "8px",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: color.line,
    backgroundColor: color.surface,
    color: color.text,
    boxShadow: shadow.subtle,
    fontFamily: font.body,
    fontSize: font.control,
    width: "100%",
  },
  content: { flexGrow: 1, minWidth: 0, overflowWrap: "anywhere" },
  description: { color: color.secondary },
  error: { color: color.dangerText },
});
