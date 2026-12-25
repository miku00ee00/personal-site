import * as stylex from "@stylexjs/stylex";
import { useEffect, useRef, useState, type MouseEvent, type Ref } from "react";

import { paths } from "#lib/shared/terminal/location.helper";
import { common, spinner } from "#terminal/design/common.style";
import { ansi } from "#terminal/design/tokens/terminal.stylex";
import type { Directory } from "#terminal/helpers/files.helper";
import { useCounters } from "#terminal/hooks/counters.hook";

import { counterStart, counterSteps } from "./counter.helper";
import { row } from "./row.style";

const heart = stylex.keyframes({
  from: { opacity: 0, transform: "translate(-50%, -35%) scale(0.6)" },
  "25%": { opacity: 1, transform: "translate(-50%, -120%) scale(1.15)" },
  to: { opacity: 0, transform: "translate(-50%, -245%) scale(0.9)" },
});

const styles = stylex.create({
  pending: { marginInlineStart: "0.5ch", fontSize: "0.85em" },
  like: {
    position: "relative",
    color: { default: ansi.red, ":hover": ansi.text },
  },
  heart: {
    position: "absolute",
    pointerEvents: "none",
    animationName: heart,
    animationDuration: "0.52s",
    animationTimingFunction: "ease-out",
    animationFillMode: "both",
  },
});

type Heart = { id: number; x: number | string; y: number | string };

export const Counter = ({
  name,
  snapshot,
  open,
  ref,
}: Readonly<{
  name: typeof paths.likes | typeof paths.views;
  snapshot: Directory["stats"];
  open: () => void;
  ref: Ref<HTMLButtonElement>;
}>) => {
  const { likes, visits, loading: fetching, addLike } = useCounters(snapshot);
  const showHearts = name === paths.likes;
  const count = showHearts ? likes : visits;
  const [spinning, setSpinning] = useState(true);
  const loading = fetching || spinning;
  useEffect(() => {
    const timer = setTimeout(() => setSpinning(false), 500);
    return () => {
      clearTimeout(timer);
      setSpinning(true);
    };
  }, []);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [displayed, setDisplayed] = useState(() => counterStart(count));
  const sequence = useRef(0);
  const current = useRef(displayed);
  const knownLikes = useRef(count);
  const pop = (x: Heart["x"], y: Heart["y"]) => {
    const id = ++sequence.current;
    setHearts((prev) => [...prev, { id, x, y }]);
  };

  useEffect(() => {
    if (loading) return;
    const from = current.current;
    if (from === count) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = count;
      knownLikes.current = count;
      setDisplayed(count);
      return;
    }

    // The visual offset is not a batch of new likes.
    const timers = counterSteps(from, count).map(({ value, at }, index) =>
      window.setTimeout(() => {
        current.current = value;
        setDisplayed(value);
        if (showHearts && knownLikes.current < count) {
          knownLikes.current++;
          pop(`${30 + ((index * 17) % 41)}%`, "50%");
        }
        if (value === count) knownLikes.current = count;
      }, at),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [count, loading, showHearts]);

  const send = (event: MouseEvent<HTMLButtonElement>) => {
    addLike();
    knownLikes.current++;
    current.current++;
    setDisplayed(current.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pop(
      event.detail ? event.clientX - rect.left : rect.width / 2,
      event.detail ? event.clientY - rect.top : rect.height / 2,
    );
  };
  return (
    <>
      <button
        type="button"
        ref={ref}
        {...stylex.props(common.control, common.row, row.file)}
        onClick={open}
        aria-busy={loading}
      >
        <span {...stylex.props(common.ellipsis)}>{name}</span>
        <span {...stylex.props(common.dim, row.count)}>
          {displayed.toLocaleString("en-US")}
        </span>
        {loading && (
          <span aria-hidden {...stylex.props(spinner.cell, styles.pending)}>
            <span {...stylex.props(spinner.frames)}>{"|/-\\|"}</span>
          </span>
        )}
      </button>
      {showHearts && (
        <button
          type="button"
          data-like
          {...stylex.props(common.control, row.icon, styles.like, row.push)}
          aria-label="Like this site"
          onClick={send}
        >
          ♥
          {hearts.map(({ id, x, y }) => (
            <span
              key={id}
              {...stylex.props(styles.heart)}
              style={{ left: x, top: y }}
              aria-hidden
              onAnimationEnd={() =>
                setHearts((current) =>
                  current.filter((heart) => heart.id !== id),
                )
              }
            >
              ♥
            </span>
          ))}
        </button>
      )}
    </>
  );
};
