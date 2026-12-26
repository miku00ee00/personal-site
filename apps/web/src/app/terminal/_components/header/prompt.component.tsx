import * as stylex from "@stylexjs/stylex";

import { terminalMedia as media } from "#terminal/design/tokens/terminal.stylex";

import { common } from "../../_design/common.style";

const styles = stylex.create({
  prompt: { whiteSpace: "pre", flex: "none" },
  shortPrompt: { display: { default: null, [media.tiny]: "none" } },
});

export const Prompt = ({
  authenticated,
  cwd = "",
  reading,
}: Readonly<{ authenticated: boolean; cwd?: string; reading?: boolean }>) => (
  <span
    {...stylex.props(styles.prompt, reading && styles.shortPrompt)}
    aria-hidden="true"
  >
    <b {...stylex.props(common.green)}>
      {authenticated ? "admin" : "guest"}@nest
    </b>
    :<strong {...stylex.props(common.blue)}>~{cwd && `/${cwd}`}</strong>${" "}
  </span>
);
