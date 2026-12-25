import * as stylex from "@stylexjs/stylex";

import { motionToken } from "#site/design/tokens/motion.stylex";

const drift = stylex.keyframes({
  "0%, 100%": { opacity: 0.54, transform: "translateY(0)" },
  "50%": { opacity: 1, transform: "translateY(-3px)" },
});

export const birdWakeMs = 820;

const blink = stylex.keyframes({
  "0%, 23%, 36%, 100%": { transform: "scaleY(1)" },
  "28%, 31%": { transform: "scaleY(0.33)" },
});

const wake = stylex.keyframes({
  from: { transform: "translateY(0)" },
  "24%": { transform: "translateY(0.5px)" },
  "58%": { transform: "translateY(-2.5px)" },
  "86%": { transform: "translateY(0.3px)" },
  to: { transform: "translateY(0)" },
});

const styles = stylex.create({
  bird: {
    width: "auto",
    height: "min(32%, 104px)",
    overflow: "visible",
    filter: {
      default: "drop-shadow(0 0 7px #bcea8420)",
      ":is(button:hover *, button:focus-visible *)":
        "drop-shadow(0 0 9px #bcea844d)",
    },
    transitionProperty: "filter",
    transitionDuration: motionToken.normal,
  },
  sleep: {
    animationName: {
      default: drift,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationDuration: "4s",
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
  },
  eye: {
    animationIterationCount: "infinite",
    transformOrigin: "23px 11px",
    animationName: {
      default: blink,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationDuration: `${birdWakeMs}ms`,
  },
  wake: {
    animationName: {
      default: wake,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationDuration: `${birdWakeMs}ms`,
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
  },
});

export const NestBird = ({
  awake,
  xstyle,
}: Readonly<{ awake: boolean; xstyle?: stylex.StyleXStyles }>) => (
  <svg
    viewBox="0 0 36 26"
    aria-hidden="true"
    shapeRendering="crispEdges"
    {...stylex.props(styles.bird, xstyle)}
  >
    {!awake && (
      <path
        {...stylex.props(styles.sleep)}
        fill="#aecc99"
        d="M27 6h3v1h-1v1h-1v1h2v1h-3V8h1V7h-1zM31 0h5v1h-1v1h-1v1h-1v1h3v1h-5V4h1V3h1V2h1V1h-3z"
      />
    )}
    <g {...stylex.props(awake && styles.wake)}>
      <path fill="#77aa83" d="M10 12H6v-1H3v2h1v2h2v2h7v-4h-3z" />
      <path
        fill="#afce90"
        d="M6 15h3v-2h2v-2h3V8h2V6h3V5h5v1h2v2h1v7h-1v2h-2v2H10v-1H8v-1H6z"
      />
      <path
        fill="#e1ecc0"
        d="M13 17h3v-2h2v-2h1v-3h1V8h2V7h3v1h1v2h1v5h-1v2h-2v2H13z"
      />
      <path fill="#648e67" d="M8 15h3v-2h2v-1h4v3h-2v1h-2v1H9v-1H8z" />
      <path fill="#8cb674" d="M9 14h2v-2h2v-1h4v2h-2v1h-2v1H9z" />
      <path fill="#f0b879" d="M27 11h2v1h2v1h-2v1h-2z" />
      <path fill="#db9976" d="M19 13h3v1h-3z" />
      {awake ? (
        <path {...stylex.props(styles.eye)} fill="#233a31" d="M22 9h2v3h-2z" />
      ) : (
        <path fill="#233a31" d="M21 10h1v1h2v-1h1v2h-4z" />
      )}
    </g>
    <path
      fill="#7f7954"
      d="M4 17h6v1h15v-1h7v2h-2v2h-2v2h-4v1H12v-1H8v-2H6v-2H4z"
    />
    <path
      fill="#bead74"
      d="M3 16h4v1h5v1h6v1h-7v-1H6v-1H3zM19 18h5v-1h4v-1h5v1h-3v1h-5v1h-6zM9 20h5v1h4v1h-5v-1H9zM21 21h3v-1h4v1h-3v1h-4z"
    />
    <path
      fill="#4a5941"
      d="M5 18h3v1H5zM16 20h5v1h-5zM10 22h4v1h-4zM18 23h5v1h-5zM27 19h3v1h-3z"
    />
    <path fill="#82b476" d="M3 17H1v-1H0v-2h3v1h1v2zM29 17v-2h2v-1h3v2h-2v1z" />
  </svg>
);
