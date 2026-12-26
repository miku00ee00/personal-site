import {
  failure,
  success,
  type Input,
  type InputContext,
  type MaybePromise,
  type Result,
} from "./command.helper";

export const noInput = (): Input<void> => ({
  usage: "",
  resolve: ({ args, usage }) =>
    args.length ? failure(usage) : success(undefined),
});

export const argument = (
  usage: string,
  complete?: Input<string>["complete"],
): Input<string> => ({
  usage,
  complete,
  resolve: ({ args }) => success(args.join(" ")),
});

export const choice = <T extends string>(...values: T[]): Input<T> => ({
  usage: values.join("|"),
  complete: ({ args }) => (args.length ? [] : values),
  resolve: ({ args, usage }) => {
    const value = values.find((option) => option === args[0]);
    return args.length === 1 && value !== undefined
      ? success(value)
      : failure(usage);
  },
});

export const chainInput = <T, U>(
  input: Input<T>,
  transform: (value: T, context: InputContext) => MaybePromise<Result<U>>,
): Input<U> => ({
  ...input,
  resolve: async (context) => {
    const result = await input.resolve(context);
    if (!result.ok) return result;
    if (context.signal.aborted) return failure("Cancelled");
    return transform(result.value, context);
  },
});

export const withFlags = <T>(
  options: Record<string, string>,
  input: Input<T>,
): Input<{ flags: string[]; value: T }> => {
  const keys = Object.keys(options);
  const flags = keys.map((key) => `-${key}`);
  const details = Object.entries(options).map(
    ([key, label]) => `-${key}  ${label}`,
  );
  const split = (args: readonly string[]) => {
    let count = 0;
    for (const flag of args) {
      if (!flag.startsWith("-")) break;
      if (
        flag === "-" ||
        !Array.from(flag.slice(1)).every((key) => keys.includes(key))
      )
        return;
      count++;
    }
    return { flags: args.slice(0, count), args: args.slice(count) };
  };

  return {
    ...input,
    usage: `[-${keys.join("")}] ${input.usage}`.trimEnd(),
    details: [...details, input.details].filter(Boolean).join("\n"),
    complete: (context) => {
      const parsed = split(context.args);
      if (!parsed) return [];
      if (!parsed.args.length && context.typed.startsWith("-")) return flags;
      return input.complete?.({ ...context, args: parsed.args }) ?? [];
    },
    resolve: async (context) => {
      const parsed = split(context.args);
      if (!parsed) return failure(context.usage);
      const result = await input.resolve({ ...context, args: parsed.args });
      return result.ok
        ? success({ flags: parsed.flags, value: result.value })
        : result;
    },
  };
};
