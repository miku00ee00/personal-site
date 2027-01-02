import * as stylex from "@stylexjs/stylex";
import { SquarePen, Trash2 } from "lucide-react";
import Link from "next/link";

import { IconButton } from "#site/components/ui/icon-button.component";
import { Magnetic } from "#site/components/ui/magnetic.component";

import { listStyles as styles } from "./content-list.style";
export function ContentActions({
  pending,
  href,
  onDelete,
}: Readonly<{ pending: boolean; href: string; onDelete: () => void }>) {
  return (
    <div {...stylex.props(styles.actions)}>
      <Link
        href={href}
        prefetch={false}
        aria-label="Edit"
        title="Edit"
        inert={pending}
        {...stylex.props(styles.iconButton)}
      >
        <Magnetic compact>
          <SquarePen size={18} />
        </Magnetic>
      </Link>
      <IconButton
        aria-label="Delete"
        title="Delete"
        size="sm"
        disabled={pending}
        onClick={onDelete}
        xstyle={[styles.iconButton, styles.deleteButton]}
      >
        <Trash2 size={18} />
      </IconButton>
    </div>
  );
}
