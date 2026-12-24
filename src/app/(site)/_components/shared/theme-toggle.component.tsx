"use client";

import * as stylex from "@stylexjs/stylex";
import { Monitor, Moon, Sun } from "lucide-react";

import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import IconButton from "#site/components/ui/icon-button.component";
import { getNextTheme } from "#site/design/theme/theme.helper";
import { useThemePreference } from "#site/design/theme/theme.hook";
import { shape } from "#site/design/tokens/layout.stylex";
const styles = stylex.create({
  icon: {
    borderTopLeftRadius: shape.pill,
    borderTopRightRadius: shape.pill,
    borderBottomRightRadius: shape.pill,
    borderBottomLeftRadius: shape.pill,
  },
  sun: {
    display: {
      default: "none",
      ":is([data-theme-preference=light] *)": "block",
    },
    height: "20px",
    width: "20px",
  },
  moon: {
    display: {
      default: "none",
      ":is([data-theme-preference=dark] *)": "block",
    },
    height: "20px",
    width: "20px",
  },
  monitor: {
    display: {
      default: "none",
      ":is([data-theme-preference=system] *)": "block",
    },
    height: "20px",
    width: "20px",
  },
});
const ThemeToggle = ({ xstyle }: { xstyle?: stylex.StyleXStyles }) => {
  const [preference, setTheme] = useThemePreference();
  const labels = defaultDictionary.common.theme;
  const description = defaultDictionary.common.switchTheme
    .replace("{current}", labels[preference])
    .replace("{next}", labels[getNextTheme(preference)]);
  return (
    <IconButton
      aria-label={description}
      title={description}
      onClick={() => setTheme(getNextTheme)}
      xstyle={[styles.icon, xstyle]}
    >
      <Sun {...stylex.props(styles.sun)} />
      <Moon {...stylex.props(styles.moon)} />
      <Monitor {...stylex.props(styles.monitor)} />
    </IconButton>
  );
};
export default ThemeToggle;
