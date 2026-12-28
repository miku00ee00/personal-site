import { clamp } from "es-toolkit";

import {
  flightFrame,
  loadBirdSprites,
  loadSpriteSheet,
  poses,
} from "#components/bird/sprites.browser";
import { getWindow } from "#modules/browser";

import {
  arc,
  createStage,
  mix,
  prepareGlass,
  progress,
  smooth,
  type Point,
} from "./stage.browser";

const center = (element: Element) => {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

const visible = (element: Element) =>
  element.getBoundingClientRect().height > 0 &&
  getComputedStyle(element).visibility === "visible";

const offset = (from: Point, to: Point) =>
  `${to.x - from.x}px ${to.y - from.y}px`;

const mealFor = (page: Document, computer: HTMLElement, compact: boolean) => {
  const item = (name: string, parts = "[data-bite]") => ({
    name,
    food: page.querySelector(`[data-desk-item="${name}"]`),
    parts,
  });
  const display = { name: "display", food: computer, parts: "[data-bite]" };
  const lamp = item("lamp");
  const header = {
    name: "header",
    food: page.querySelector("header"),
    parts: "a, button",
  };
  if (compact) {
    const intro = item("intro", "h1, p");
    return [
      display,
      {
        name: "links",
        food: intro.food,
        parts: "[data-social-links] > *, :scope > button",
      },
      intro,
      lamp,
      header,
    ];
  }
  return [
    item("pencil"),
    item("books"),
    lamp,
    header,
    item("record"),
    item("letter"),
    item("coffee"),
    item("intro", "h1, p, [data-social-links]"),
    display,
  ];
};

// Time each snap to the arrival of the next piece, then swallow the last one.
const feedingPose = (contact: number, peck: boolean) => {
  if (contact < -290) return poses.stand;
  if (contact < -190) return poses.crouch;
  if (contact < -85) return peck ? poses.stand : poses.open;
  if (contact < 30) return peck ? poses.peck : poses.bite;
  if (contact < 130) return poses.full;
  if (contact < 245) return poses.swallow;
  return poses.happy;
};

export const playEnding = async (
  dialog: HTMLDialogElement,
  frame: HTMLIFrameElement,
  screen: HTMLDivElement,
  canvas: HTMLCanvasElement,
  art: HTMLDivElement,
  signal: AbortSignal,
) => {
  const animations: Animation[] = [];
  signal.addEventListener(
    "abort",
    () => {
      for (const animation of animations) animation.cancel();
    },
    { once: true },
  );

  const animate = (
    target: Element,
    keyframes: Keyframe[],
    duration: number,
    delay = 0,
  ) => {
    const animation = target.animate(keyframes, {
      duration,
      delay,
      fill: "forwards",
      easing: "ease-in-out",
    });
    animations.push(animation);
    return animation;
  };
  const fadeIn = [{ opacity: 0 }, { opacity: 1 }];
  const fadeOut = [{ opacity: 1 }, { opacity: 0 }];
  const hint = dialog.querySelector("button");
  const line = screen.querySelector<HTMLElement>("[data-speech]");
  const glass = screen.querySelector("canvas");
  if (!line || !glass) throw new Error("Missing terminal prompt");
  const message = line.textContent;
  const words = message.trimEnd().replace(/\.+$/u, "").length;
  if (getWindow().matchMedia("(prefers-reduced-motion: reduce)").matches) {
    line.style.width = "auto";
    if (hint) animate(hint, fadeOut, 200, 820);
    await animate(art, fadeIn, 360, 1100).finished;
    return;
  }
  const page = dialog.ownerDocument;
  const computer = frame.closest<HTMLElement>("[data-terminal-case]");
  const terminal = frame.closest("dialog");
  const slot = frame.closest<HTMLElement>('[data-desk-item="display"]');
  if (!terminal || !computer || !slot) throw new Error("Missing desk terminal");
  const compact = !slot.offsetWidth;
  const typeMs = compact ? 1760 : 2600;
  if (hint) animate(hint, fadeOut, 360, typeMs - 500);

  // Give the dots their own slower beat, then hold for one cursor blink.
  const full = `${message.length}ch`;
  const typing = animate(
    line,
    [
      { width: "0ch" },
      { width: "0ch", offset: 0.07, easing: `steps(${words}, end)` },
      {
        width: `${words}ch`,
        offset: 0.44,
        easing: `steps(${message.length - words}, end)`,
      },
      { width: full, offset: 0.65 },
      { width: full },
    ],
    typeMs,
  );
  typing.effect?.updateTiming({ easing: "linear" });
  const [drawBird, drawNest] = await Promise.all([
    loadBirdSprites(),
    loadSpriteSheet("/hungry-bird-nest.png", 3),
    typing.finished,
  ]);
  signal.throwIfAborted();

  const stage = createStage(canvas, signal);
  const { ctx, width, height, shadow, burst, sip, pages, crumbs, clear } =
    stage;
  const play = async (
    duration: number,
    draw: (t: number, ms: number) => void,
  ) => {
    const start = performance.now();
    let t = 0;
    while (t < 1) {
      const now = await new Promise<number>(requestAnimationFrame);
      signal.throwIfAborted();
      t = progress(now - start, 0, duration);
      clear();
      draw(t, t * duration);
    }
  };

  const nest = art.querySelector<HTMLElement>("[data-nest]");
  const digits = art.querySelectorAll<HTMLSpanElement>(
    "h1 span:not([data-nest])",
  );
  const paper = art.querySelector<HTMLElement>("[data-paper]");
  if (!nest || !paper) throw new Error("Missing 404 artwork");
  for (const el of [nest, paper, ...digits]) el.style.visibility = "hidden";
  art.style.opacity = "1";

  const expanded = terminal.matches(":modal");
  const start = center(computer);
  const unit = compact
    ? Math.min(94, width * 0.22, height * 0.17)
    : Math.min(130, height * 0.23);
  let size = unit * 0.92;
  // A phone has no desk slot. Fold the case down beside the bird before it bites.
  const stride = Math.min(width * 0.21, unit * 2);
  const home = compact
    ? { x: width / 2 + stride, y: height * 0.84 }
    : center(slot);
  let position = compact ? { x: width / 2 - stride, y: home.y } : home;
  const miniature =
    (unit * 1.46) / Math.max(computer.offsetWidth, computer.offsetHeight);
  const scaleX = compact ? miniature : slot.offsetWidth / computer.offsetWidth;
  const scaleY = compact
    ? miniature
    : slot.offsetHeight / computer.offsetHeight;
  const zoom = `${scaleX} ${scaleY}`;
  const origin = offset(start, home);

  const fracture = prepareGlass(glass);
  // Two small pecks spread the cracks, then the last push sends pixels flying.
  animate(
    line.parentElement!,
    [{ opacity: 1 }, { opacity: 0.55, offset: 0.42 }, { opacity: 0 }],
    550,
    120,
  );
  animate(
    screen,
    [
      { transform: "none" },
      { transform: "translateY(-2px)", offset: 0.1 },
      { transform: "none", offset: 0.25 },
      { transform: "none", offset: 0.45 },
      { transform: "translateY(3px)", offset: 0.55 },
      { transform: "none" },
    ],
    610,
  );
  await play(640, (t) =>
    fracture(
      0.26 * progress(t, 0, 0.12) +
        0.39 * progress(t, 0.45, 0.54) +
        0.35 * progress(t, 0.9, 1),
      0,
    ),
  );

  // Keep the winning iframe mounted so cancel always returns to the same session.
  if (expanded) {
    animate(
      terminal,
      [{ backgroundColor: "#10181100", backdropFilter: "blur(0px)" }],
      560,
      170,
    );
    animate(computer, [{ translate: origin, scale: zoom }], 560, 170);
  }
  // A wave runs across the desk. Leave its contents in their layout slots
  // so a cancelled ending can restore them just by cancelling the animations.
  for (const el of page.querySelectorAll<HTMLElement>("[data-desk-item]")) {
    if (el === slot || !visible(el)) continue;
    const p = center(el);
    const distance = Math.hypot(p.x - home.x, p.y - home.y);
    const push =
      (p.x < home.x ? -1 : 1) *
      Math.min(compact ? 0.28 : 1, 480 / (1 + distance));
    const lamp = el.dataset.deskItem === "lamp";
    animate(
      el,
      [
        { rotate: "0deg", translate: "none" },
        {
          rotate: `${push * (lamp ? 27 : 14)}deg`,
          translate: `${push * 35}px ${lamp ? 0 : compact ? -9 : -38}px`,
          offset: 0.24,
        },
        {
          rotate: `${push * -9}deg`,
          translate: `${-8 * push}px 5px`,
          offset: 0.52,
        },
        {
          rotate: `${push * 4}deg`,
          translate: `${4 * push}px -6px`,
          offset: 0.76,
        },
        { rotate: "0deg", translate: "none" },
      ],
      lamp ? 1060 : 640,
      60 + distance * 0.3,
    );
  }
  await play(790, (t, ms) => {
    const pop = smooth(progress(t, 0, 0.28));
    if (t < 0.3) fracture(1, pop);
    const u = smooth(progress(t, 0.16, 0.96));
    const jump = arc(t);
    const point = {
      x: mix(start.x, position.x, u),
      y: mix(start.y, position.y, u) - jump * size * 0.88,
    };
    burst(start, size * 1.75, progress(t, 0, 0.89), true);
    const pose =
      t < 0.45 ? poses.leap : t < 0.84 ? flightFrame(ms) : poses.crouch;
    const facing = compact && t >= 0.45 && t < 0.84 ? -1 : 1;
    drawBird(
      ctx,
      pose,
      point.x,
      point.y,
      size * pop * (1 + jump * 0.22),
      facing,
    );
  });

  const glow = page.querySelector("[data-desk-glow]");

  const fly = async (to: Point, duration: number, facing: number) => {
    const from = position;
    const heading = to.x < from.x ? -1 : 1;
    const rise = Math.max(
      0,
      Math.min(
        compact ? size * 0.58 : height * 0.13,
        Math.min(from.y, to.y) - size * 0.48,
      ),
    );
    await play(duration, (t, ms) => {
      const u = smooth(t);
      const lift = rise * arc(t);
      const p = { x: mix(from.x, to.x, u), y: mix(from.y, to.y, u) - lift };
      shadow(p, size, lift);
      const pose =
        t < 0.13 ? poses.crouch : t > 0.91 ? poses.stand : flightFrame(ms);
      drawBird(
        ctx,
        pose,
        p.x,
        p.y,
        size,
        compact && t < 0.82 ? heading : facing,
      );
    });
  };

  for (const { name, food, parts } of mealFor(page, computer, compact)) {
    const shell = name === "display";
    if (!food || !visible(food)) continue;
    const bites = [...food.querySelectorAll(parts)].filter(visible).reverse();
    if (!bites.length && name === "links") continue;
    if (!bites.length) bites.push(food);
    const target = shell ? home : center(food);
    const edge = Math.min(size * 1.25, width / 2);
    const faceRight = compact
      ? shell || position.x >= width / 2
      : target.x >= clamp(position.x, edge, width - edge);
    const facing = faceRight ? 1 : -1;
    const next = size + unit * (compact ? 0.12 : 0.1);
    // On a narrow screen stay below the next line, then follow the text up.
    const inset = Math.min(width / 2, next * 0.7);
    const below = (bite: Element) =>
      Math.min(
        stage.height - next * 0.55,
        bite.getBoundingClientRect().bottom + next * 0.42,
      );
    const to = compact
      ? {
          x: width / 2 - facing * stride,
          y: shell ? home.y : Math.max(...bites.map(below)),
        }
      : {
          x: clamp(target.x - facing * size * 0.8, inset, width - inset),
          y: clamp(target.y - size * 0.04, next * 0.6, height - next * 0.48),
        };
    const distance = Math.hypot(position.x - to.x, position.y - to.y);
    const flight = Math.min(
      530,
      compact ? 240 + distance * 0.5 : 270 + distance * 0.4,
    );
    const peck = name === "pencil" || name === "coffee" || name === "links";
    const snaps = Math.min(compact ? 4 : 3, bites.length);
    const interval = compact ? 205 : peck ? 260 : 210;
    const approach = shell ? (compact ? 380 : 540) : peck ? 280 : 350;
    const lastSnap = approach + (snaps - 1) * interval;
    const feast = lastSnap + (shell ? 490 : 360);
    const climb = compact && name === "intro" && snaps > 1;
    const endY = climb ? below(bites[bites.length - 1]) : to.y;
    const birdY = (ms: number) =>
      climb ? mix(to.y, endY, smooth(progress(ms, approach, lastSnap))) : to.y;
    const beak = (ms: number) => ({
      x: to.x + facing * size * 0.52,
      y: birdY(ms) + size * (peck ? 0.33 : 0.02),
    });

    if (name === "lamp") {
      animate(
        food,
        [
          { rotate: "0deg" },
          { rotate: "-22deg" },
          { rotate: "16deg" },
          { rotate: "0deg" },
        ],
        flight,
      );
      if (glow) animate(glow, [{ opacity: 0 }], 220, flight + feast * 0.4);
      animate(
        dialog,
        [
          { backgroundColor: "transparent" },
          { backgroundColor: "#16193166", offset: 0.18 },
          { backgroundColor: "#12172d10" },
        ],
        520,
        flight + feast * 0.4,
      );
    }

    if (!compact || !shell) await fly(to, flight, facing);
    const points = bites.map(center);
    // Parts inherit their desk item's rotation. Aim in that local coordinate
    // system so a saucer and its cup both end up at the beak.
    const local = new DOMMatrix(
      bites[0] === food ? undefined : getComputedStyle(food).transform,
    ).inverse();
    const letters = name === "intro" || name === "header" || name === "links";
    const rotation = name === "record" ? 480 : letters ? 34 : 103;
    const delayFor = (index: number) =>
      Math.floor((snaps * index) / bites.length) * interval;
    for (const [i, bite] of bites.entries()) {
      const point = points[i];
      const delay = delayFor(i);
      const mouth = beak(delay + approach);
      const spin = (i % 2 ? 1 : -1) * facing;
      const turn = spin * rotation * (compact ? 0.36 : 1);
      const pull = local.transformPoint({
        x: mouth.x - point.x,
        y: mouth.y - point.y,
        w: 0,
      });
      const lift = (i % 2 ? 0.19 : -0.34) * size * (compact ? 0.4 : 1);
      const fling = spin * size * (compact ? 0.1 : letters ? 0.38 : 0.27);
      animate(
        bite,
        [
          {
            scale: shell ? zoom : "1",
            translate: shell ? origin : "0px 0px",
            rotate: "0deg",
          },
          {
            translate: shell ? origin : `${fling}px ${lift}px`,
            rotate: `${turn * -0.23}deg`,
            scale: shell ? zoom : "1.07",
            offset: 0.3,
          },
          {
            translate: shell
              ? offset(start, {
                  x: mix(home.x, mouth.x, 0.48),
                  y: mix(home.y, mouth.y, 0.48),
                })
              : `${pull.x * 0.48 + fling * 0.5}px ${pull.y * 0.48 + lift}px`,
            rotate: `${turn * 0.43}deg`,
            scale: shell
              ? `${scaleX * 0.56} ${scaleY * 0.56}`
              : name === "letter"
                ? "0.78 0.23"
                : "0.57",
            opacity: 1,
            offset: 0.64,
          },
          {
            translate: shell ? offset(start, mouth) : `${pull.x}px ${pull.y}px`,
            rotate: `${turn}deg`,
            scale: "0.01",
            opacity: 0,
          },
        ],
        approach,
        delay,
      );
    }
    if (name === "header" || name === "record")
      animate(food, fadeOut, feast * 0.16, feast * 0.8);

    await play(feast, (t, ms) => {
      const index = Math.max(
        0,
        Math.min(snaps - 1, Math.round((ms - approach) / interval)),
      );
      const contact = ms - approach - index * interval;
      const snap = arc(progress(contact, -100, 90));
      const recoil = arc(progress(contact, 30, 130));
      const hop = arc(progress(ms, lastSnap + 115, feast));
      const reach = size * (0.14 * snap - 0.07 * recoil);
      const lift = size * (0.04 * recoil + (shell ? 0.23 : 0.12) * hop);
      const now = mix(
        size,
        next,
        smooth(progress(ms, lastSnap, lastSnap + 190)),
      );
      const mouth = beak(ms);
      if (name === "coffee") sip(target, mouth, t);
      if (name === "books" || name === "letter") pages(target, mouth, t);
      if (letters) {
        for (const [i, point] of points.entries()) {
          crumbs(point, mouth, (ms - delayFor(i)) / approach);
        }
      }
      const point = { x: to.x + facing * reach, y: birdY(ms) - lift };
      shadow(point, now, lift);
      drawBird(ctx, feedingPose(contact, peck), point.x, point.y, now, facing);
      burst(mouth, size * 0.42, progress(contact, -20, 200));
    });
    position = { x: to.x, y: endY };
    size = next;
  }

  // Meet the empty nest at the same scale as the seated frames.
  const end = center(nest);
  const restingSize = nest.getBoundingClientRect().width;
  const from = position;
  const lift = Math.max(0, Math.min(from.y - size * 0.48, stage.height * 0.23));
  const side = from.x > end.x ? -1 : 1;
  for (const el of [paper, ...digits]) el.style.visibility = "visible";
  animate(paper, fadeIn, 940);
  for (const [i, digit] of digits.entries()) {
    const sign = i ? 1 : -1;
    const tucked = `translate(${-sign * 0.44}em,0.28em) rotate(${-sign * 12}deg) scale(0.48)`;
    animate(
      digit,
      [
        { opacity: 0, transform: tucked },
        { opacity: 0, transform: tucked, offset: 0.34 },
        {
          opacity: 1,
          transform: `translate(${sign * 0.04}em,-0.04em) rotate(${sign * 3}deg)`,
          offset: 0.8,
        },
        { transform: "none", opacity: 1 },
      ],
      1250 + i * 150,
    );
  }

  await play(1400, (t, ms) => {
    const arrival = smooth(progress(t, 0.26, 0.78));
    ctx.globalAlpha = arrival;
    drawNest(ctx, 0, end.x, end.y + 10 * (1 - arrival), restingSize);
    ctx.globalAlpha = 1;
    const across = smooth(progress(t, 0, 0.93));
    const glide = smooth(t);
    const x =
      mix(from.x, end.x, across) +
      (compact ? side * stride * 0.2 * arc(across) : 0);
    const y =
      mix(from.y, end.y - restingSize * 0.13, glide) - lift * arc(glide);
    const scale = mix(
      size,
      restingSize * 0.93,
      smooth(progress(t, 0.12, 0.94)),
    );
    const pose =
      t < 0.14 ? poses.leap : t < 0.9 ? flightFrame(ms) : poses.glide;
    drawBird(ctx, pose, x, y, scale, t < 0.54 ? side : 1);
  });

  // A quick landing bounce, a long yawn, then tuck in before the favicon takes over.
  const landing = [0, 95, 205, 410, 555, 885, 1035, 1215];
  await play(1470, (_, ms) => {
    const pose = 1 + landing.findLastIndex((start) => ms >= start);
    drawNest(ctx, pose, end.x, end.y, restingSize);
  });
  clear();
  nest.style.visibility = "visible";
};
