// Only public, virtual values belong here.
export const publicEnvironment = (
  author: string,
  authenticated: boolean,
  title = "",
) => {
  const user = authenticated ? "admin" : "guest";
  return new Map([
    ["SITE_NAME", title],
    ["HOSTNAME", "nest"],
    ["AUTHOR", author],
    ["OS", "NestOS"],
    ["SHELL", "/bin/bash"],
    ["EDITOR", "vim"],
    ["HOME", `/home/${user}`],
    ["USER", user],
    ["TERM", "xterm-256color"],
    ["FAVORITE_NUMBER", "39"],
    ["SECRET", "try running 'miku'"],
  ]);
};

export const environmentText = (env: ReadonlyMap<string, string>) =>
  [
    "# NestOS environment",
    ...Array.from(env, ([key, value]) => `${key}=${JSON.stringify(value)}`),
  ].join("\n");
