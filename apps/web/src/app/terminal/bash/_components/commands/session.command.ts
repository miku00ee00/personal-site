import { getWindow } from "#modules/browser";

import { defineCommand } from "./command.helper";
import { argument, noInput } from "./input.helper";

export const echo = defineCommand({
  name: "echo",
  description: "Print text and $VARIABLE values",
  input: argument("[text]", ({ typed, env }) =>
    typed.startsWith("$") ? Array.from(env.keys(), (key) => `$${key}`) : [],
  ),
  run: (text, { env }) =>
    text.replace(
      /\$([A-Za-z_][A-Za-z0-9_]*)/gu,
      (_, key: string) => env.get(key) ?? "",
    ),
});

export const clear = defineCommand({
  name: "clear",
  description: "Clear the screen",
  input: noInput(),
  run: (_, { clear }) => clear(),
});

export const logout = defineCommand({
  name: "logout",
  description: "End the admin session",
  input: noInput(),
  run: async (_, { authenticated }) => {
    if (!authenticated) return "Already signed in as guest.";
    const { logout } = await import("#/actions/auth.actions");
    await logout();
    getWindow().location.reload();
  },
});

export const history = defineCommand({
  name: "history",
  description: "Show recent commands",
  input: noInput(),
  run: (_, { history }) =>
    history.map((value, i) => `${i + 1}  ${value}`).join("\n"),
});
