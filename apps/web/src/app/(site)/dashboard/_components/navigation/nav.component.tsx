"use client";

import * as stylex from "@stylexjs/stylex";
import {
  ArrowLeft,
  FileText,
  FolderOpen,
  House,
  MessageCircle,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useRequiredContext } from "#hooks/required-context.hook";
import { ROUTES } from "#modules/routes/routes.const";
import { ThemeToggle } from "#site/components/theme/theme-toggle.component";
import { Magnetic } from "#site/components/ui/magnetic.component";

import { LogoutButton } from "./logout-button.component";
import { styles } from "./nav.style";
import { DashboardNavigationContext } from "./navigation-context.const";
import { PasskeyButton } from "./passkey-button.component";

const navItems = [
  { name: "Homepage", path: ROUTES.DASHBOARD.HOME, icon: House },
  { name: "Posts", path: ROUTES.DASHBOARD.POSTS, icon: FileText },
  { name: "Thoughts", path: ROUTES.DASHBOARD.THOUGHTS, icon: MessageCircle },
  { name: "Files", path: ROUTES.DASHBOARD.FILES, icon: FolderOpen },
];

export function Nav() {
  const pathname = usePathname();
  const { allowNavigation } = useRequiredContext(DashboardNavigationContext);
  return (
    <aside {...stylex.props(styles.sidebar)}>
      <div {...stylex.props(styles.header)}>
        <Link
          href={ROUTES.HOME}
          onNavigate={(event) => {
            if (!allowNavigation()) event.preventDefault();
          }}
          aria-label="Back"
          title="Back"
          {...stylex.props(styles.back)}
        >
          <Magnetic compact>
            <ArrowLeft size={20} aria-hidden />
            <span {...stylex.props(styles.label)}>Back</span>
          </Magnetic>
        </Link>
        <ThemeToggle />
      </div>
      <nav aria-label="Dashboard" {...stylex.props(styles.nav)}>
        {navItems.map(({ name, path, icon: Icon }) => (
          <Link
            key={path}
            href={path}
            onNavigate={(event) => {
              if (pathname !== path && !allowNavigation())
                event.preventDefault();
            }}
            aria-label={name}
            title={name}
            aria-current={pathname === path ? "page" : undefined}
            {...stylex.props(styles.link, pathname === path && styles.current)}
          >
            <Magnetic compact>
              <Icon size={20} aria-hidden />
              <span {...stylex.props(styles.label)}>{name}</span>
            </Magnetic>
          </Link>
        ))}
      </nav>
      <div {...stylex.props(styles.account)}>
        <PasskeyButton />
        <LogoutButton
          labelStyle={styles.label}
          onBeforeLogout={allowNavigation}
        />
      </div>
    </aside>
  );
}
