"use client";

import * as stylex from "@stylexjs/stylex";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { ROUTES } from "#modules/routes/routes.const";

import { styles } from "./nav.style";

type Props = Readonly<{ href: string; label: string; children: ReactNode }>;

export const NavLink = ({ href, label, children }: Props) => {
  const pathname = usePathname();
  const current = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      aria-current={current ? "page" : undefined}
      {...stylex.props(
        href === ROUTES.HOME ? styles.back : styles.link,
        current && styles.current,
      )}
    >
      {children}
    </Link>
  );
};
