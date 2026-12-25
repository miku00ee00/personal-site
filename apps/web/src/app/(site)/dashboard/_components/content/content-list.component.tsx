"use client";
import * as stylex from "@stylexjs/stylex";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";

import Button from "#site/components/ui/button.component";

import DashboardShell from "../layout/dashboard-shell.component";
import { listStyles as styles } from "./content-list.style";
export default function ContentList({
  title,
  createLabel,
  onCreate,
  children,
}: Readonly<{
  title: string;
  createLabel: string;
  onCreate: () => void;
  children: ReactNode;
}>) {
  return (
    <DashboardShell
      title={title}
      actions={
        <Button onClick={onCreate}>
          <Plus size={18} aria-hidden />
          {createLabel}
        </Button>
      }
    >
      <div {...stylex.props(styles.list)}>
        {children || <p {...stylex.props(styles.meta)}>No content here yet.</p>}
      </div>
    </DashboardShell>
  );
}
