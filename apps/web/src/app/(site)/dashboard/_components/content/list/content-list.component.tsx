import * as stylex from "@stylexjs/stylex";
import { Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Magnetic } from "#site/components/ui/magnetic.component";

import { PageShell } from "../../page-shell.component";
import { listStyles as styles } from "./content-list.style";
export function ContentList({
  title,
  createLabel,
  href,
  children,
}: Readonly<{
  title: string;
  createLabel: string;
  href: string;
  children: ReactNode;
}>) {
  return (
    <PageShell
      title={title}
      actions={
        <Link href={href} prefetch={false} {...stylex.props(styles.create)}>
          <Magnetic compact>
            <Plus size={18} aria-hidden />
            {createLabel}
          </Magnetic>
        </Link>
      }
    >
      <div {...stylex.props(styles.list)}>
        {children || <p {...stylex.props(styles.meta)}>No content here yet.</p>}
      </div>
    </PageShell>
  );
}
