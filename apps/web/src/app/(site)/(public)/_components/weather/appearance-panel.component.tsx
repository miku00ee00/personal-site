import * as stylex from "@stylexjs/stylex";
import { useAtom } from "jotai";
import {
  CircleOff,
  Cloud,
  CloudFog,
  CloudRain,
  CloudSun,
  Monitor,
  Moon,
  MoonStar,
  Palette,
  Snowflake,
  Stars,
  Sun,
  Sunrise,
  type LucideIcon,
} from "lucide-react";

import { ENV } from "#env/env.browser";
import { getWindow } from "#modules/browser";
import { defaultDictionary } from "#modules/dictionary";
import { IconButton } from "#site/components/ui/icon-button.component";
import { Magnetic } from "#site/components/ui/magnetic.component";
import { Theme, themes } from "#site/design/theme/theme.const";
import { getNextTheme } from "#site/design/theme/theme.helper";
import {
  useResolvedTheme,
  useThemePreference,
} from "#site/design/theme/theme.hook";
import { color } from "#site/design/tokens/color.stylex";
import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { foundation } from "../../_design/foundation.style";
import type { useMenu } from "../layout/menu.hook";
import { shell } from "../layout/public-shell.style";
import { ambientEnabledAtom, ambientSettingsAtom } from "./ambient.atom";
import type { AmbientSettings, AmbientTheme } from "./ambient.helper";
import { AtmosphereSlider } from "./atmosphere-slider.component";

const schemes = { system: Monitor, light: Sun, dark: Moon };
const preview = ENV.NODE_ENV === "development";
const scenes = [
  ["auto", "Auto", CloudSun],
  ["sunlight", "Sunlight", Sun],
  ["starlight", "Starlight", MoonStar],
  ["clouds", "Clouds", Cloud],
  ["mist", "Mist", CloudFog],
  ["rain", "Rain", CloudRain],
  ["snow", "Snow", Snowflake],
  ["off", "Off", CircleOff],
] as const satisfies ReadonlyArray<
  [AmbientSettings["scene"] | "off", string, LucideIcon]
>;

const styles = stylex.create({
  root: { display: "contents" },
  trigger: {
    gridColumn: "-2",
    gridRow: "1",
    width: shape.touch,
    height: shape.touch,
    color: { default: color.text, ":hover": color.accentText },
  },
  emblem: { display: "flex", alignItems: "center" },
  details: { display: "grid", gap: "3px", justifyItems: "center" },
  weather: { color: color.accentText },
  mode: { marginRight: "9px", color: color.secondary },
  expanded: { color: color.accent },
  controls: {
    display: "grid",
    gap: space.sm,
    width: "min(640px, 100%)",
    marginLeft: "auto",
    padding: space.xs,
    color: color.text,
  },
  group: { padding: 0, margin: 0, minWidth: 0 },
  schemes: {
    display: "flex",
    justifyContent: { default: "flex-end", [media.phone]: "space-between" },
    gap: { default: space.xl, [media.phone]: space.xs },
    fontSize: { default: font.bodySize, [media.phone]: font.control },
  },
  button: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    height: shape.touch,
    color: {
      default: color.text,
      ":hover": color.accentText,
      ":focus-visible": color.accentText,
    },
    transition: `color ${motionToken.fast} ease`,
  },
  scenes: {
    display: "grid",
    gridTemplateColumns: {
      default: "repeat(8, 1fr)",
      [media.tablet]: "repeat(4, 1fr)",
    },
    rowGap: space.sm,
  },
  scene: { height: "56px" },
  sceneContent: { display: "grid", justifyItems: "center", gap: "6px" },
  selected: { color: color.accentText, fontWeight: font.semibold },
  sliders: {
    display: "grid",
    gridTemplateColumns: { default: "1fr 1fr", [media.tablet]: "1fr" },
    columnGap: space.xl,
    color: color.secondary,
    opacity: { default: 1, ":disabled": 0.5 },
  },
  credit: {
    textAlign: "right",
    color: color.secondary,
    fontSize: font.tiny,
    textUnderlineOffset: "2px",
  },
});

export const AppearancePanel = ({
  menu,
  scene,
}: Readonly<{
  menu: ReturnType<typeof useMenu>;
  scene: AmbientTheme | null;
}>) => {
  const open = menu.appearanceOpen;
  const [preference, setTheme] = useThemePreference();
  const resolved = useResolvedTheme();
  const [settings, setSettings] = useAtom(ambientSettingsAtom);
  const [enabled, setEnabled] = useAtom(ambientEnabledAtom);
  const selected = enabled ? settings.scene : "off";
  const [, sceneName, SceneIcon] =
    scenes.find(([key]) => key === (scene ?? selected)) ?? scenes[0];
  const WeatherIcon =
    scene === "sunlight" ? Sunrise : scene === "starlight" ? Stars : SceneIcon;
  const ModeIcon = resolved === Theme.DARK ? Moon : Sun;
  const labels = defaultDictionary.common.theme;
  const mode =
    preference === Theme.SYSTEM
      ? `System (${labels[resolved]})`
      : labels[preference];
  const description = defaultDictionary.common.switchTheme
    .replace("{current}", `${mode}, ${sceneName}`)
    .replace("{next}", labels[getNextTheme(preference)]);

  return (
    <div
      {...stylex.props(styles.root)}
      onPointerEnter={(event) => menu.enter("appearance", event)}
    >
      <IconButton
        ref={menu.appearanceTrigger}
        xstyle={[styles.trigger, open && styles.expanded]}
        aria-controls="appearance-panel"
        aria-expanded={open}
        aria-label={description}
        aria-description="Hover, tap or press Down Arrow for appearance settings."
        onFocus={menu.focusAppearance}
        onKeyDown={(event) => menu.keyDown("appearance", event)}
        onClick={(event) => {
          const touch =
            event.nativeEvent instanceof PointerEvent &&
            event.nativeEvent.pointerType === "touch";
          if (touch || !getWindow().matchMedia("(hover: hover)").matches) {
            menu.toggle("appearance", event);
          } else setTheme(getNextTheme);
        }}
      >
        <span aria-hidden="true" {...stylex.props(styles.emblem)}>
          <Palette size={27} strokeWidth={1.65} />
          <span {...stylex.props(styles.details)}>
            <WeatherIcon size={15} {...stylex.props(styles.weather)} />
            <ModeIcon
              size={12}
              strokeWidth={2.2}
              {...stylex.props(styles.mode)}
            />
          </span>
        </span>
      </IconButton>
      <section
        id="appearance-panel"
        aria-label="Appearance"
        hidden={menu.musicOpen || menu.open}
        inert={!open}
        data-lenis-prevent
        {...stylex.props(shell.panel, open && shell.panelOpen)}
      >
        <div {...stylex.props(styles.controls)}>
          <fieldset
            aria-label="Color scheme"
            {...stylex.props(shell.previewFade, styles.group, styles.schemes)}
          >
            {themes.map((theme) => {
              const Icon = schemes[theme];
              return (
                <button
                  key={theme}
                  type="button"
                  aria-pressed={preference === theme}
                  onClick={() => setTheme(theme)}
                  {...stylex.props(
                    styles.button,
                    preference === theme && styles.selected,
                    foundation.focus,
                  )}
                >
                  <Magnetic compact>
                    <Icon size={15} aria-hidden="true" />
                    {labels[theme]}
                  </Magnetic>
                </button>
              );
            })}
          </fieldset>
          <fieldset
            aria-label="Atmosphere"
            {...stylex.props(shell.previewFade, styles.group, styles.scenes)}
          >
            {scenes.map(([scene, label, Icon]) => (
              <button
                key={scene}
                type="button"
                data-scene={scene}
                aria-pressed={selected === scene}
                title={
                  scene === "auto"
                    ? preview
                      ? "Preview sample weather"
                      : "Follow local weather"
                    : undefined
                }
                onClick={() => {
                  // Re-enable only after replacing a saved Auto selection.
                  if (scene !== "off") setSettings({ ...settings, scene });
                  setEnabled(scene !== "off");
                }}
                {...stylex.props(
                  styles.button,
                  styles.scene,
                  selected === scene && styles.selected,
                  foundation.focus,
                )}
              >
                <Magnetic compact>
                  <span {...stylex.props(styles.sceneContent)}>
                    <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
                    {label}
                  </span>
                </Magnetic>
              </button>
            ))}
          </fieldset>
          <fieldset
            disabled={!enabled}
            aria-label="Weather effects"
            {...stylex.props(styles.group, styles.sliders)}
          >
            <AtmosphereSlider
              control="intensity"
              value={settings.intensity}
              onChange={(intensity) => setSettings({ ...settings, intensity })}
            />
            <AtmosphereSlider
              control="speed"
              value={settings.speed}
              onChange={(speed) => setSettings({ ...settings, speed })}
            />
          </fieldset>
          {!preview && selected === "auto" && scene && (
            <p {...stylex.props(shell.previewFade, styles.credit)}>
              <a href="https://open-meteo.com/" rel="noreferrer">
                Open-Meteo
              </a>
              {" · "}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                rel="noreferrer"
              >
                CC BY 4.0
              </a>
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
