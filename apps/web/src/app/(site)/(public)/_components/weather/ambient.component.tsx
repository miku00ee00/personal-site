import * as stylex from "@stylexjs/stylex";
import { Snowflake } from "lucide-react";
import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { getWindow } from "#modules/browser";
import { phoneQuery } from "#site/design/index";
import { media, shape } from "#site/design/tokens/layout.stylex";

import type { AmbientSettings, AmbientTheme } from "./ambient.helper";

const drifting = stylex.keyframes({
  from: { transform: "translate(-4vw, -4vh) rotate(-25deg)" },
  "33%": { transform: "translate(2vw, 32vh) rotate(35deg)" },
  "66%": { transform: "translate(-1vw, 68vh) rotate(70deg)" },
  to: { transform: "translate(4vw, 104vh) rotate(130deg)" },
});
const falling = stylex.keyframes({
  from: { transform: "translate(0, -6vh) rotate(12deg)" },
  to: { transform: "translate(-23vh, 106vh) rotate(12deg)" },
});
const ripple = stylex.keyframes({
  "0%": { transform: "scale(0.1)", opacity: 0 },
  "5%": { opacity: 0.7 },
  "30%, 100%": { transform: "scale(1)", opacity: 0 },
});
const float = stylex.keyframes({
  from: { transform: "translate(-12px, 20px)", opacity: 0.1 },
  to: { transform: "translate(24px, -32px)", opacity: 0.8 },
});
const shimmer = stylex.keyframes({
  from: { opacity: 0.18 },
  to: { opacity: 0.9 },
});
const breeze = stylex.keyframes({
  from: { transform: "translateX(-6vw)" },
  to: { transform: "translateX(6vw)" },
});

// On white paper the highlights need a colored sky behind them.
const light = ":is([data-theme=light] *)";
const nightVeil = "radial-gradient(ellipse, currentColor, transparent 68%)";
const styles = stylex.create({
  sky: {
    position: "fixed",
    inset: 0,
    zIndex: -1,
    pointerEvents: "none",
    overflow: "clip",
    maskImage:
      "radial-gradient(ellipse at center, transparent 12%, #0003 30%, black 66%)",
  },
  reading: {
    // Keep the scene continuous behind the text, including on narrow screens.
    maskImage:
      "radial-gradient(ellipse at center, #0006 12%, #0009 50%, black 90%)",
  },
  intensity: (value: number) => ({ opacity: value / 100 }),
  paused: { animationPlayState: "paused" },
  snow: {
    backgroundImage: {
      default:
        "linear-gradient(145deg, #618aad40, transparent 65%), radial-gradient(ellipse at bottom right, #618aad33, transparent 62%)",
      [light]:
        "radial-gradient(ellipse at 15% 105%, #fff, transparent 48%), linear-gradient(145deg, #a7d1ec, #e9f8ff 48%, #b5daef)",
    },
    color: "light-dark(#24648e, #d8eeff)",
  },
  rain: {
    backgroundImage: {
      default:
        "linear-gradient(165deg, #47698773, transparent 74%), radial-gradient(ellipse at bottom, #36577655, transparent 70%)",
      [light]:
        "radial-gradient(ellipse at 85% 33%, #f7fbff, transparent 54%), linear-gradient(165deg, #98afc7, #d7e6ee 45%, #eaf3f6 72%, #a3bfd0)",
    },
    color: "light-dark(#255179, #96c7e9)",
  },
  sunlight: {
    backgroundImage: {
      default:
        "linear-gradient(123deg, transparent 12%, #ffdb9021 14% 21%, transparent 23% 25%, #ffdb901a 27% 37%, transparent 39%), linear-gradient(123deg, #ffc5702b, transparent 60%)",
      [light]: `linear-gradient(123deg, transparent 9%, #fffbedb8 11% 18%, transparent 20% 22%, #fffdf6e6 24% 33%, transparent 35% 37%, #fff9e58c 38% 40%, transparent 41%),
         radial-gradient(ellipse at 20% 0%, #ffedab, transparent 50%),
         linear-gradient(126deg, #f4b479, #ffdfac 30%, #fffaf1 65%, #ffe5cb)`,
    },
    color: "light-dark(#c1730d, #ffd797)",
  },
  starlight: {
    backgroundImage: {
      default:
        "radial-gradient(ellipse at 95% 0%, #3c457985, transparent 64%), radial-gradient(ellipse at bottom left, #242943aa, transparent 54%)",
      [light]:
        "radial-gradient(ellipse at 95% 0%, #a3afed, transparent 65%), radial-gradient(ellipse at 0% 110%, #abbef1, transparent 58%), linear-gradient(145deg, #d9dcff, #fff2f0 56%, #ede3fa)",
    },
    color: "light-dark(#494490, #e5e5ff)",
  },
  clouds: {
    backgroundImage: {
      default: "linear-gradient(155deg, #68819e4d, transparent 70%)",
      [light]:
        "linear-gradient(160deg, #96c5ee, #d2e9fa 46%, #fffaf3 79%, #d4e6f4)",
    },
    color: "light-dark(#ffffffed, #aec8e524)",
  },
  mist: {
    backgroundImage: {
      default: "linear-gradient(10deg, #b8c8d13d, transparent 56%, #b8c8d130)",
      [light]:
        "linear-gradient(174deg, #b9cece, #edf1eb 35%, #fff8ee 50%, #c4d6d4 77%, #a9bfbe)",
    },
    color: "light-dark(#ffffffed, #daecff21)",
  },
  particle: {
    position: "absolute",
    top: 0,
    borderRadius: shape.round,
    animationIterationCount: "infinite",
    animationTimingFunction: "linear",
    animationPlayState: "inherit",
    display: {
      default: null,
      [media.phone]: {
        default: null,
        ":nth-child(even)": "none",
      },
    },
  },
  flurry: { animationName: drifting },
  crystal: {
    filter: { default: null, [light]: "drop-shadow(0 1px 1px white)" },
  },
  ice: {
    backgroundColor: "light-dark(white, currentColor)",
    boxShadow: {
      default: "0 0 5px currentColor",
      [light]: "0 1px 2px 1px #5998c2, 0 0 5px #fff",
    },
  },
  drop: {
    animationName: falling,
    backgroundImage: {
      default: "linear-gradient(transparent, currentColor)",
      [light]:
        "linear-gradient(transparent, #4a7a99 58%, currentColor 90%, #fff)",
    },
    width: { default: "1px", [light]: "1.5px" },
  },
  ring: {
    animationName: ripple,
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "currentColor",
    boxShadow: { default: null, [light]: "0 1px 0 #fff, inset 0 1px 0 #fff" },
  },
  slow: {
    animationDirection: "alternate",
    animationTimingFunction: "ease-in-out",
  },
  dust: {
    animationName: float,
    backgroundColor: "currentColor",
    boxShadow: {
      default: "0 0 5px currentColor",
      [light]: "0 0 2px 1px #fff9e1, 0 0 7px #efa223",
    },
  },
  star: {
    animationName: shimmer,
    backgroundColor: "currentColor",
    boxShadow: "0 0 5px currentColor",
  },
  glint: {
    scale: { default: null, [light]: "1.3" },
    clipPath:
      "polygon(50% 0, 61% 38%, 100% 50%, 61% 62%, 50% 100%, 39% 62%, 0 50%, 39% 38%)",
  },
  veil: {
    animationName: breeze,
    borderRadius: 0,
    width: "90vw",
  },
  bank: {
    height: { default: "48vh", [light]: "min(46vh, 48vw)" },
    backgroundImage: {
      default: nightVeil,
      [light]: `radial-gradient(ellipse 21% 43% at 47% 45%, currentColor 24%, transparent),
         radial-gradient(ellipse 22% 32% at 68% 54%, currentColor 22%, transparent),
         radial-gradient(ellipse 25% 30% at 30% 56%, currentColor 15%, transparent),
         radial-gradient(ellipse 44% 29% at 49% 65%, #8aacc58c, transparent)`,
    },
  },
  haze: {
    height: "16vh",
    backgroundImage: {
      default: nightVeil,
      [light]: `radial-gradient(ellipse 48% 36% at 48% 40%, currentColor, transparent),
         radial-gradient(ellipse 44% 22% at 56% 74%, #739a9c4d, transparent)`,
    },
  },
});

// Keep the same distribution across scene changes.
const particles = Array.from({ length: 80 }, (_, i) => ({
  x: (i * 61.803) % 100,
  y: (i * 41.421) % 100,
  depth: (i * 0.732) % 1,
  phase: (i * i * 0.64575) % 1,
}));

const counts = {
  mist: 6,
  clouds: 6,
  sunlight: 32,
  starlight: 64,
  rain: 80,
  snow: 80,
};

const renderParticle = (
  theme: AmbientTheme,
  { x, y, depth, phase }: (typeof particles)[number],
) => {
  const size = 1 + 3 * depth;
  const draw = (
    seconds: number,
    xstyle: stylex.StyleXStyles,
    style: CSSProperties,
    children?: ReactNode,
  ) => {
    const duration = seconds * (2 - depth);
    return (
      <i
        key={x}
        {...stylex.props(styles.particle, xstyle)}
        style={{
          left: `${x}%`,
          top: `${y}%`,
          opacity: 0.2 + depth * 0.48,
          animationDuration: `${duration}s`,
          animationDelay: `-${phase * duration}s`,
          ...style,
        }}
      >
        {children}
      </i>
    );
  };

  switch (theme) {
    case "clouds":
    case "mist":
      return draw(
        14,
        [
          styles.slow,
          styles.veil,
          theme === "mist" ? styles.haze : styles.bank,
        ],
        {
          left: `${x - 40}%`,
          opacity: 1,
        },
      );
    case "rain":
      if (y > 82) return draw(3, styles.ring, { width: 36, height: 8 });
      return draw(1.1, styles.drop, {
        top: 0,
        left: `calc(${x}% + ${x * 0.23}vh)`,
        height: 16 + depth * 22,
      });
    case "snow":
      if (depth > 0.87)
        return draw(
          10,
          [styles.flurry, styles.crystal],
          { top: 0 },
          <Snowflake size={14} strokeWidth={1.4} />,
        );
      return draw(10, [styles.flurry, styles.ice], {
        top: 0,
        width: size,
        height: size,
      });
    case "sunlight":
      return draw(5, [styles.slow, styles.dust], {
        width: size,
        height: size,
      });
    case "starlight": {
      const glint = depth > 0.8;
      const width = glint ? 11 : size;
      return draw(5, [styles.slow, styles.star, glint && styles.glint], {
        width,
        height: width,
      });
    }
  }
};

type Props = Readonly<{
  theme: AmbientTheme | null;
  reading: boolean;
  settings: AmbientSettings;
}>;

const blendMs = 1200;

export const Ambient = ({ theme, reading, settings }: Props) => {
  const [[from, to], setScene] = useState([theme, theme] as const);
  const incoming = useRef<HTMLDivElement>(null);
  const outgoing = useRef<HTMLDivElement>(null);
  const layers = from === to ? [to] : [from, to];
  const { speed } = settings;

  useLayoutEffect(() => {
    if ((!from && !to) || !speed) return;
    // Retiming the duration would jump to a new point on each particle's path.
    const syncSpeed = () => {
      for (const layer of [incoming.current, outgoing.current]) {
        for (const animation of layer?.getAnimations({ subtree: true }) ?? []) {
          if (animation instanceof CSSAnimation)
            animation.updatePlaybackRate(speed);
        }
      }
    };
    syncSpeed();
    // Crossing the phone breakpoint starts or removes half the particles.
    if (speed === 1) return;
    const phone = getWindow().matchMedia(phoneQuery);
    phone.addEventListener("change", syncSpeed);
    return () => phone.removeEventListener("change", syncSpeed);
  }, [from, to, speed]);

  useLayoutEffect(() => {
    if (theme === to) return;
    if (from === to) {
      setScene([to, theme]);
      return;
    }
    // Finish an interrupted blend quickly and go straight to the latest choice.
    for (const layer of [incoming.current, outgoing.current]) {
      for (const fade of layer?.getAnimations() ?? [])
        fade.updatePlaybackRate(5);
    }
  }, [from, to, theme]);

  useLayoutEffect(() => {
    if (from === to) return;
    const timing = { duration: blendMs, easing: "ease-in-out" };
    const enter = incoming.current?.animate([{ opacity: 0 }, {}], timing);
    const exit = outgoing.current?.animate([{}, { opacity: 0 }], {
      ...timing,
      fill: "forwards",
    });
    const fade = exit ?? enter;
    if (fade) fade.onfinish = () => setScene([to, to]);
    return () => {
      enter?.cancel();
      exit?.cancel();
    };
  }, [from, to]);

  return layers.map(
    (layer) =>
      layer && (
        <div
          key={layer}
          ref={layer === to ? incoming : outgoing}
          aria-hidden="true"
          data-ambient={layer}
          {...stylex.props(
            styles.sky,
            styles[layer],
            reading && styles.reading,
            speed === 0 && styles.paused,
            styles.intensity(settings.intensity),
          )}
        >
          {particles
            .slice(0, counts[layer])
            .map((particle) => renderParticle(layer, particle))}
        </div>
      ),
  );
};
