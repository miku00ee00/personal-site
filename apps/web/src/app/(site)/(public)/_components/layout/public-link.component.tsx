"use client";
import Link from "next/link";
import type { ComponentProps } from "react";

import { usePublicNavigation } from "../page-transition/page-transition.component";

export function PublicLink({
  href,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "prefetch"> &
  Readonly<{ href: string }>) {
  const { navigate, prefetch } = usePublicNavigation();
  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      onMouseEnter={(event) => {
        props.onMouseEnter?.(event);
        prefetch(href);
      }}
      onFocus={(event) => {
        props.onFocus?.(event);
        prefetch(href);
      }}
      onNavigate={(event) => {
        event.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </Link>
  );
}
