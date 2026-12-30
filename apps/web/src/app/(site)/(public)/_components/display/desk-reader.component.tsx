import * as stylex from "@stylexjs/stylex";
import Image from "next/image";
import { useLayoutEffect, useRef } from "react";

import { getWindow } from "#modules/browser";

import { objectShadow } from "../../_design/materials.stylex";
import { readerDissolve } from "./reader-dissolve.browser";

const styles = stylex.create({
  seat: {
    position: "absolute",
    top: "2px",
    left: 9,
    width: "min(7.5cqw, 16.5dvh)",
    aspectRatio: "2 / 3",
    // Face outward so the boots hang over the bezel and clear the screen.
    transform: "translate(-50%, -68%) scaleX(-1)",
    filter: `drop-shadow(${objectShadow.detail})`,
    pointerEvents: "none",
  },
  image: { display: "block", width: "100%", height: "100%" },
  hidden: { visibility: "hidden" },
  particles: {
    position: "absolute",
    top: "-50%",
    left: "-50%",
    width: "200%",
    height: "200%",
    pointerEvents: "none",
  },
});

export const DeskReader = ({ enlarged }: { enlarged: boolean }) => {
  const image = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const progress = useRef(Number(enlarged));

  useLayoutEffect(() => {
    const target = Number(enlarged);
    const start = progress.current;
    const sprite = image.current;
    const layer = canvas.current;
    if (start === target || !sprite || !layer) return;
    const reduced = getWindow().matchMedia("(prefers-reduced-motion: reduce)");
    const draw =
      !reduced.matches && sprite.naturalWidth && readerDissolve(sprite, layer);
    if (!draw) {
      progress.current = target;
      return;
    }
    sprite.style.visibility = "hidden";
    const finish = () => {
      sprite.style.visibility = "";
      layer.width = 0;
    };
    const since = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - since) / 520;
      progress.current = enlarged
        ? Math.min(1, start + elapsed)
        : Math.max(0, start - elapsed);
      if (progress.current === target) {
        finish();
        return;
      }
      draw(progress.current);
      frame = requestAnimationFrame(tick);
    };
    tick(since);
    return () => {
      cancelAnimationFrame(frame);
      finish();
    };
  }, [enlarged]);

  return (
    <div aria-hidden {...stylex.props(styles.seat)}>
      <Image
        width={432}
        height={648}
        unoptimized
        ref={image}
        alt=""
        src="/lumi-reading.avif"
        draggable={false}
        {...stylex.props(styles.image, enlarged && styles.hidden)}
      />
      <canvas
        ref={canvas}
        width={0}
        height={0}
        {...stylex.props(styles.particles)}
      />
    </div>
  );
};
