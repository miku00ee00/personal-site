import dynamic from "next/dynamic";

import {
  defaults,
  maxAutoSpeed,
  type SnakeOptions,
  validOptions,
} from "#components/snake/options.helper";

import {
  defineCommand,
  failure,
  success,
  type Input,
  type LiveOutput,
} from "./command.helper";

const Snake = dynamic(
  () => import("#terminal/components/snake/snake.component"),
  { loading: () => <>Loading…</> },
);
const flags = ["--auto", "--speed"];
const options: Input<Required<SnakeOptions>> = {
  usage: "[--auto] [--speed N] [WIDTHxHEIGHT]",
  details: [
    "Default 16x12. Width 8–32, height 6–20.",
    "Try snake 24x16 or snake 24 16.",
    "Start with snake --auto or press M to toggle autoplay.",
    "Arrows or WASD take control. Eat apples and avoid your body.",
    "Both modes start at 1×. Use + or - to adjust each mode.",
    `Manual 0.5–4×, auto 0.5–${maxAutoSpeed}×. Try snake --auto --speed 16.`,
    "The edges wrap. Space pauses, R restarts, Ctrl+C exits.",
  ].join("\n"),
  complete: ({ args }) =>
    args.at(-1) === "--speed"
      ? []
      : flags.filter((flag) => !args.includes(flag)),
  resolve: ({ args, usage }) => {
    const size: string[] = [];
    let auto = false;
    let speed: number | undefined;
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (arg === "--auto" && !auto) auto = true;
      else if (arg === "--speed" && speed === undefined) {
        const value = args[++i] ?? "";
        if (!/^\d*\.?\d+$/u.test(value)) return failure(usage);
        speed = Number(value);
      } else size.push(arg);
    }
    const result = { ...defaults, auto, speed: speed ?? defaults.speed };
    if (size.length) {
      const match = /^(\d{1,2})(?: ?[x×] ?| )(\d{1,2})$/iu.exec(size.join(" "));
      if (!match) return failure(usage);
      result.width = Number(match[1]);
      result.height = Number(match[2]);
    }
    return validOptions(result) ? success(result) : failure(usage);
  },
};

export const snake = defineCommand({
  name: "snake",
  description: "Play Snake in the terminal",
  input: options,
  run: async (settings, { display, signal }) => {
    const done = Promise.withResolvers<void>();
    const show = (controls: LiveOutput["controls"]) =>
      display({ content, controls });
    const content = (
      <Snake
        {...settings}
        controls={show}
        maxBoardHeight="calc(100cqh - 5.5em)"
        onError={done.reject}
      />
    );
    signal.addEventListener("abort", () => done.resolve(), { once: true });
    show([]);
    await done.promise;
  },
});
