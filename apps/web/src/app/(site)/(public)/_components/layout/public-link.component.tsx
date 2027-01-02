"use client";
import Link from "next/link";
import type { ComponentProps } from "react";

import { useRequiredContext } from "#hooks/required-context.hook";

import { PublicNavigationContext } from "../page-transition/page-transition.component";

export function PublicLink({
  href,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "prefetch"> &
  Readonly<{ href: string }>) {
  const { navigate } = useRequiredContext(PublicNavigationContext);
  return (
    <Link
      {...props}
      href={href}
      prefetch="auto"
      onNavigate={(event) => {
        event.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </Link>
  );
}
