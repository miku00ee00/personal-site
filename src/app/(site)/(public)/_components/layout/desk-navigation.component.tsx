"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, type ComponentProps } from "react";

export const NavigationContext = createContext<(href: string) => void>(
  () => undefined,
);
export function DeskLink({
  href,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "prefetch"> &
  Readonly<{ href: string }>) {
  const router = useRouter();
  const navigate = useContext(NavigationContext);
  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      onMouseEnter={(event) => {
        props.onMouseEnter?.(event);
        router.prefetch(href);
      }}
      onFocus={(event) => {
        props.onFocus?.(event);
        router.prefetch(href);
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
