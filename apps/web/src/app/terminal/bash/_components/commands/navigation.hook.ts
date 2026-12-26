import { match } from "ts-pattern";

import { useTerminalNavigation } from "#terminal/components/navigation/navigation.hook";

import { defineCommand, failure, success, type Input } from "./command.helper";
import { noInput } from "./input.helper";
import { directory, filePath } from "./path.input";

const loginInput: Input<boolean> = {
  usage: "[--passkey]",
  // Keep accidental credentials out of history and completion output.
  redact: (line) => (line.trim() === "login --passkey" ? line : "login"),
  complete: ({ args }) => (args.length ? [] : ["--passkey"]),
  resolve: ({ args, usage }) =>
    match(args)
      .with([], () => success(false))
      .with(["--passkey"], () => success(true))
      .otherwise(() => failure(usage)),
};

export const useNavigationCommands = () => {
  const terminal = useTerminalNavigation();

  return [
    defineCommand({
      name: "tree",
      description: "Return to the directory tree",
      input: noInput(),
      run: () => terminal.tree(),
    }),
    defineCommand({
      name: "cd",
      description: "Change directory (.. goes up, ~ goes home)",
      input: directory(),
      run: (path) => terminal.bash(path),
    }),
    defineCommand({
      name: "less",
      description: "Read a file, q to return",
      input: filePath(),
      run: (path) => terminal.less(path),
    }),
    defineCommand({
      name: "vim",
      description: "Open an editor, :w saves locally",
      input: filePath(true),
      run: (path) => terminal.vim(path),
    }),
    defineCommand({
      name: "login",
      description: "Sign in with an access token or passkey",
      input: loginInput,
      run: (passkey) => terminal.auth(passkey),
    }),
    defineCommand({
      name: "reboot",
      description: "Restart NestOS",
      input: noInput(),
      run: (_, { reset }) => {
        reset();
        terminal.reboot();
      },
    }),
  ];
};
