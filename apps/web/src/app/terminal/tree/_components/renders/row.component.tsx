import * as stylex from "@stylexjs/stylex";
import { useStore } from "jotai";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode, RefCallback } from "react";

import { REPOSITORY_URL, ROUTES } from "#modules/routes/routes.const";
import { sendToDesk } from "#terminal/browser/desk.browser";
import { deskAtom } from "#terminal/components/navigation/navigation.atom";
import { common } from "#terminal/design/common.style";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

import type { DirectoryProps, FileProps } from "../tree.type";
import { row } from "./row.style";

const styles = stylex.create({
  jump: {
    color: { default: ansi.cyan, ":hover": ansi.text },
    fontVariantLigatures: "none",
  },
  expanded: { scrollMarginBottom: "var(--line)" },
  file: { color: "inherit" },
  repository: { flexGrow: 1 },
});

export const SiteLink = ({
  href,
  ref,
}: Readonly<{ href?: string; ref?: RefCallback<HTMLElement> }>) =>
  href ? (
    <a
      ref={ref}
      href={href}
      title={href}
      target="_top"
      aria-label={`Open ${href}`}
      {...stylex.props(common.control, row.action, styles.jump)}
    >
      {"->"}
    </a>
  ) : null;

export const Repository = ({ node, ref }: FileProps) => (
  <a
    ref={ref}
    href={REPOSITORY_URL}
    title={REPOSITORY_URL}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={`Open ${node.name} on GitHub in a new tab`}
    {...stylex.props(
      common.control,
      common.row,
      row.trigger,
      styles.repository,
    )}
  >
    <span {...stylex.props(common.ellipsis)}>{node.name}</span>
    <span aria-hidden {...stylex.props(row.action, styles.jump)}>
      {"->"}
    </span>
  </a>
);

export const Directory = ({
  node,
  ref,
  expanded,
  toggle,
  count = node.children.length,
}: DirectoryProps & Readonly<{ count?: number }>) => (
  <>
    <button
      ref={ref}
      type="button"
      {...stylex.props(
        common.control,
        common.row,
        row.trigger,
        common.blue,
        expanded && styles.expanded,
      )}
      aria-expanded={expanded}
      onClick={() => toggle(node.key)}
    >
      <span {...stylex.props(common.ellipsis)}>{node.name}/</span>
      <span {...stylex.props(common.dim, row.count)}>({count})</span>
    </button>
    <SiteLink href={node.siteHref} />
  </>
);

export const File = ({
  node,
  ref,
  children,
  detail,
  action,
  busy,
}: FileProps &
  Readonly<{
    children?: ReactNode;
    detail?: ReactNode;
    action?: ReactNode;
    busy?: boolean;
  }>) => {
  const store = useStore();
  const router = useRouter();
  return (
    <>
      <Link
        ref={ref}
        href={node.href}
        replace
        scroll={false}
        prefetch="auto"
        onNavigate={(event) => {
          if (store.get(deskAtom) === undefined)
            return router.prefetch(node.href, { kind: "full" });
          event.preventDefault();
          sendToDesk({
            type: "terminal:navigate",
            hash: `#${node.href.slice(ROUTES.TERMINAL.length)}`,
          });
        }}
        {...stylex.props(common.control, common.row, row.trigger, styles.file)}
        aria-busy={busy}
      >
        <span {...stylex.props(common.ellipsis)} title={node.name}>
          {children ?? node.name}
        </span>
        {detail}
      </Link>
      {action}
      <SiteLink href={node.siteHref} />
    </>
  );
};
