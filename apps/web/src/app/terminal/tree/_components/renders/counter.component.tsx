import * as stylex from "@stylexjs/stylex";
import { delay, noop } from "es-toolkit";
import { useEffect, useRef, useState } from "react";

import { useRequiredContext } from "#hooks/required-context.hook";
import { getWindow } from "#modules/browser";
import { common, spinner } from "#terminal/design/common.style";
import { ansi } from "#terminal/design/tokens/terminal.stylex";
import { useCounters } from "#terminal/hooks/counters.hook";

import { DirectoryContext } from "../directory-context.const";
import type { FileProps } from "../tree.type";
import { File } from "./row.component";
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
    top: "50%",
    pointerEvents: "none",
    animationName: heart,
    animationDuration: "0.52s",
    animationTimingFunction: "ease-out",
    animationFillMode: "both",
  },
});

const counterStart = (snapshot: number) => Math.max(0, snapshot - 50);

const counterSteps = (from: number, to: number) => {
  const delta = to - from;
  const steps = Math.min(Math.abs(delta), 12);
  return Array.from({ length: steps }, (_, index) => {
    const progress = (index + 1) / steps;
    return {
      value: from + Math.round(delta * progress),
      // Spread the last few ticks out and finish within 600 ms.
      at: Math.round(steps * (20 * progress + 30 * progress ** 3)),
    };
  });
};

const useAnimatedCount = (total: number, fetching: boolean) => {
  const [spinning, setSpinning] = useState(true);
  const [value, setValue] = useState(() => counterStart(total));
  const current = useRef(value);
  const loading = fetching || spinning;

  useEffect(() => {
    const controller = new AbortController();
    void delay(500, { signal: controller.signal }).then(
      () => setSpinning(false),
      noop,
    );
    return () => {
      controller.abort();
      setSpinning(true);
    };
  }, []);

  useEffect(() => {
    if (loading || current.current === total) return;
    const show = (next: number) => {
      current.current = next;
      setValue(next);
    };
    if (getWindow().matchMedia("(prefers-reduced-motion: reduce)").matches) {
      show(total);
      return;
    }

    const timers = counterSteps(current.current, total).map(({ value, at }) =>
      setTimeout(() => show(value), at),
    );
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, [loading, total]);

  return { value, loading };
};

const Counter = ({
  value,
  loading,
}: Readonly<{ value: number; loading: boolean }>) => (
  <>
    <span {...stylex.props(common.dim, row.count)}>
      {value.toLocaleString("en-US")}
    </span>
    {loading && (
      <span aria-hidden {...stylex.props(spinner.cell, styles.pending)}>
        <span {...stylex.props(spinner.frames)}>{"|/-\\|"}</span>
      </span>
    )}
  </>
);

const maxHearts = 12;
type Heart = { id: number; delay: number };

const LikeButton = ({
  value,
  onClick,
}: Readonly<{ value: number; onClick: () => void }>) => {
  const previous = useRef(value);
  const sequence = useRef(0);
  const [hearts, setHearts] = useState<Heart[]>([]);

  useEffect(() => {
    const delta = value - previous.current;
    previous.current = value;
    if (
      delta <= 0 ||
      getWindow().matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    // A single counter tick can cover several new likes.
    const count = Math.min(delta, maxHearts);
    const added = Array.from({ length: count }, (_, index) => ({
      id: ++sequence.current,
      delay: (index * 100) / count,
    }));
    setHearts((current) => [...current, ...added].slice(-maxHearts));
  }, [value]);

  return (
    <button
      type="button"
      data-like
      {...stylex.props(common.control, row.action, styles.like)}
      aria-label="Like this site"
      onClick={onClick}
    >
      ♥
      {hearts.map(({ id, delay }) => (
        <span
          key={id}
          {...stylex.props(styles.heart)}
          style={{
            left: `${30 + ((id * 17) % 41)}%`,
            animationDelay: `${delay}ms`,
          }}
          aria-hidden
          onAnimationEnd={() =>
            setHearts((current) => current.filter((item) => item.id !== id))
          }
        >
          ♥
        </span>
      ))}
    </button>
  );
};

export const Likes = (props: FileProps) => {
  const { stats } = useRequiredContext(DirectoryContext);
  const { likes, loading, addLike } = useCounters(stats);
  const [baseline] = useState(likes);
  const count = useAnimatedCount(likes, loading);
  // The visual offset of 50 is never a batch of real likes.
  const value = Math.max(count.value, Math.min(baseline, likes));
  return (
    <File
      {...props}
      busy={count.loading}
      detail={<Counter {...count} />}
      action={<LikeButton value={value} onClick={addLike} />}
    />
  );
};

export const Visits = (props: FileProps) => {
  const { stats } = useRequiredContext(DirectoryContext);
  const { visits, loading } = useCounters(stats);
  const count = useAnimatedCount(visits, loading);
  return (
    <File {...props} busy={count.loading} detail={<Counter {...count} />} />
  );
};
