import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";

import { useRequiredContext } from "#hooks/required-context.hook";
import { AuthContext } from "#terminal/components/auth-context.const";
import { useTerminalNavigation } from "#terminal/components/navigation/navigation.hook";
import { common } from "#terminal/design/common.style";

import type { NodeProps, ShortcutProps } from "../tree.type";
import { SiteLink } from "./row.component";
import { row } from "./row.style";

export const Shortcut = ({
  node,
  ref,
  run,
  children,
}: ShortcutProps & Readonly<{ run?: () => void; children?: ReactNode }>) => (
  <>
    {run ? (
      <button
        ref={ref}
        type="button"
        onClick={run}
        {...stylex.props(common.control, row.trigger)}
      >
        {node.name}
      </button>
    ) : (
      <span {...stylex.props(common.ellipsis)}>{children ?? node.name}</span>
    )}
    <SiteLink ref={run ? undefined : ref} href={node.siteHref} />
  </>
);

export const Home = (props: ShortcutProps) => (
  <Shortcut {...props}>
    <strong {...stylex.props(common.blue)}>{props.node.name}</strong>
  </Shortcut>
);

export const Shell = (props: ShortcutProps) => {
  const terminal = useTerminalNavigation();
  return <Shortcut {...props} run={() => terminal.bash()} />;
};

export const Program = ({ node, ref, play }: NodeProps) => (
  <button
    type="button"
    ref={ref}
    onClick={play}
    {...stylex.props(common.control, row.trigger, common.green)}
  >
    {node.name}
  </button>
);

export const Auth = (props: ShortcutProps) => {
  const terminal = useTerminalNavigation();
  return <Shortcut {...props} run={() => terminal.auth()} />;
};

export const Dashboard = (props: ShortcutProps) =>
  useRequiredContext(AuthContext) ? (
    <Shortcut {...props} />
  ) : (
    <Auth {...props} />
  );
