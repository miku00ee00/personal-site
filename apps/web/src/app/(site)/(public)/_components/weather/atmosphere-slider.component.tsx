import * as stylex from "@stylexjs/stylex";
import { useSpring } from "framer-motion";
import * as motion from "framer-motion/m";
import { useState } from "react";

import { color } from "#site/design/tokens/color.stylex";
import { shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";

import { shell } from "../layout/public-shell.style";
import { defaults } from "./ambient.helper";

const controls = {
  intensity: {
    name: "Intensity",
    min: 10,
    max: 100,
    step: 5,
    format: (value: number) => `${value}%`,
  },
  speed: {
    name: "Speed",
    min: 0,
    max: 2,
    step: 0.25,
    format: (value: number) => (value ? `${value}×` : "Still"),
  },
};

const forced = "@media (forced-colors: active)";
const held = ":has(input[data-adjusting])";
const highlight =
  ":has(input:enabled:is(:hover, [data-adjusting], :focus-visible))";
const styles = stylex.create({
  row: {
    position: "relative",
    isolation: "isolate",
    display: "grid",
    gridTemplateColumns: "9ch minmax(0, 1fr) 5ch",
    alignItems: "center",
    gap: space.xs,
    minHeight: shape.touch,
    userSelect: "none",
    "--tray-opacity": { default: null, [held]: "1" },
    "--isolate": { default: "0", [held]: "1" },
    "--knob-scale": { default: "1", [highlight]: "1.3" },
    "--halo": {
      default: "transparent",
      [highlight]: `color-mix(in srgb, ${color.accent} 18%, transparent)`,
    },
    "--readout": { default: color.secondary, [held]: color.accentText },
    "::before": {
      content: '""',
      position: "absolute",
      inset: "0 -8px",
      zIndex: -1,
      borderRadius: shape.control,
      backgroundColor: "light-dark(#fffffff0, #18181bf0)",
      opacity: "var(--isolate)",
      transitionProperty: "opacity",
      transitionDelay: "var(--tray-delay, 0ms)",
      transitionDuration: motionToken.fast,
    },
  },
  dial: {
    position: "relative",
    height: shape.touch,
    outline: {
      default: "none",
      ":has(input:focus-visible)": `2px solid ${color.focus}`,
    },
    outlineOffset: "-3px",
    borderRadius: shape.control,
  },
  // The native range owns focus, hit testing, keyboard steps and touch dragging.
  input: {
    width: "100%",
    height: "100%",
    margin: 0,
    cursor: { default: "pointer", ":disabled": "default" },
    touchAction: "pan-y",
    accentColor: color.accent,
    opacity: { default: 0, [forced]: 1 },
    appearance: { default: "none", [forced]: "auto" },
    "::-webkit-slider-thumb": {
      appearance: { default: "none", [forced]: "auto" },
      width: "12px",
      height: "12px",
    },
    "::-moz-range-thumb": { width: "12px", height: "12px", borderWidth: 0 },
  },
  rail: (progress: number) => ({
    "--progress": `${progress * 100}%`,
    position: "absolute",
    pointerEvents: "none",
    display: { default: "block", [forced]: "none" },
    // The thumb's center travels one radius short of the input edges.
    insetInline: "6px",
    top: "calc(50% - 1px)",
    height: "2px",
    backgroundImage: `linear-gradient(to right, ${color.accent} var(--progress), color-mix(in srgb, ${color.muted} 45%, transparent) var(--progress))`,
  }),
  scale: {
    position: "absolute",
    inset: "6px 0 auto",
    display: "flex",
    justifyContent: "space-between",
  },
  tick: {
    width: "1px",
    height: "3px",
    backgroundColor: color.muted,
    opacity: 0.45,
  },
  major: { height: "6px", opacity: 0.78 },
  center: { height: "8px", backgroundColor: color.accentText, opacity: 1 },
  knob: {
    position: "absolute",
    top: "-4px",
    left: "calc(var(--progress) - 5px)",
    width: "10px",
    height: "10px",
    borderRadius: shape.round,
    backgroundColor: color.accent,
    scale: "var(--knob-scale)",
    boxShadow: "0 0 0 4px var(--halo), 0 0 10px 3px var(--halo)",
    transitionProperty: "scale, box-shadow",
    transitionDuration: motionToken.fast,
    transitionTimingFunction: motionToken.ease,
  },
  value: {
    height: "1.5em",
    lineHeight: 1.5,
    textAlign: "right",
    fontVariantNumeric: "tabular-nums",
    color: "var(--readout)",
    overflow: "clip",
    whiteSpace: "pre",
    transitionProperty: "color",
    transitionDuration: motionToken.fast,
  },
  reel: (index: number) => ({
    display: "block",
    transform: `translateY(${index * -1.5}em)`,
    transitionProperty: "transform",
    transitionTimingFunction: motionToken.ease,
    transitionDuration: motionToken.fast,
  }),
});

type Props = Readonly<{
  control: keyof typeof controls;
  value: number;
  onChange: (value: number) => void;
}>;

export const AtmosphereSlider = ({ control, value, onChange }: Props) => {
  const { name, min, max, step, format } = controls[control];
  const steps = (max - min) / step;
  const index = Math.round((value - min) / step);
  const speed = control === "speed";
  const ticks = speed ? steps * 2 : steps;
  const pull = useSpring(0, { stiffness: 480, damping: 24, mass: 0.5 });
  const [adjusting, setAdjusting] = useState(false);
  const reset = () => onChange(defaults[control]);
  return (
    <label {...stylex.props(shell.previewFade, styles.row)}>
      {name}
      <span {...stylex.props(styles.dial)}>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          data-adjusting={adjusting || undefined}
          aria-label={name}
          aria-valuetext={format(value)}
          title={`Double-click or press Delete to reset to ${format(defaults[control])}`}
          onChange={(event) => onChange(event.target.valueAsNumber)}
          onDoubleClick={reset}
          onKeyDown={(event) => {
            if (event.key === "Delete") reset();
          }}
          onPointerMove={(event) => {
            if (
              event.pointerType !== "mouse" ||
              event.buttons ||
              event.currentTarget.matches(":disabled")
            )
              return;
            const center =
              6 + ((event.currentTarget.clientWidth - 12) * index) / steps;
            const offset = event.nativeEvent.offsetX - center;
            pull.set(Math.abs(offset) < 18 ? offset * 0.18 : 0);
          }}
          onPointerLeave={() => pull.set(0)}
          onPointerDown={(event) => {
            if (event.currentTarget.matches(":disabled")) {
              event.preventDefault();
              return;
            }
            if (!event.isPrimary || event.button !== 0) return;
            pull.jump(0);
            event.currentTarget.setPointerCapture(event.pointerId);
            setAdjusting(true);
          }}
          onLostPointerCapture={() => setAdjusting(false)}
          onBlur={() => setAdjusting(false)}
          {...stylex.props(styles.input)}
        />
        <span aria-hidden="true" {...stylex.props(styles.rail(index / steps))}>
          <span {...stylex.props(styles.scale)}>
            {Array.from({ length: ticks + 1 }, (_, i) => (
              <i
                key={i}
                {...stylex.props(
                  styles.tick,
                  i % 2 === 0 && styles.major,
                  speed && i === ticks / 2 && styles.center,
                )}
              />
            ))}
          </span>
          <motion.span {...stylex.props(styles.knob)} style={{ x: pull }} />
        </span>
      </span>
      <span aria-hidden="true" {...stylex.props(styles.value)}>
        <span {...stylex.props(styles.reel(index))}>
          {Array.from({ length: steps + 1 }, (_, i) =>
            format(min + i * step),
          ).join("\n")}
        </span>
      </span>
    </label>
  );
};
