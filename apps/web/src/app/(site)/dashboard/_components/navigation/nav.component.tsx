import * as stylex from "@stylexjs/stylex";
import {
  ArrowLeft,
  FileText,
  FolderOpen,
  House,
  MessageCircle,
} from "lucide-react";

import { ROUTES } from "#modules/routes/routes.const";
import { ThemeToggle } from "#site/components/theme/theme-toggle.component";
import { Magnetic } from "#site/components/ui/magnetic.component";

import { LogoutButton } from "./logout-button.component";
import { NavLink } from "./nav-link.component";
import { styles } from "./nav.style";
import { PasskeyButton } from "./passkey-button.component";

const navItems = [
  { name: "Homepage", path: ROUTES.DASHBOARD.HOME, icon: House },
  { name: "Posts", path: ROUTES.DASHBOARD.POSTS, icon: FileText },
  { name: "Thoughts", path: ROUTES.DASHBOARD.THOUGHTS, icon: MessageCircle },
  { name: "Files", path: ROUTES.DASHBOARD.FILES, icon: FolderOpen },
];

export const Nav = () => (
  <aside {...stylex.props(styles.sidebar)}>
    <div {...stylex.props(styles.header)}>
      <NavLink href={ROUTES.HOME} label="Back">
        <Magnetic compact>
          <ArrowLeft size={20} aria-hidden />
          <span {...stylex.props(styles.label)}>Back</span>
        </Magnetic>
      </NavLink>
      <ThemeToggle />
    </div>
    <nav aria-label="Dashboard" {...stylex.props(styles.nav)}>
      {navItems.map(({ name, path, icon: Icon }) => (
        <NavLink key={path} href={path} label={name}>
          <Magnetic compact>
            <Icon size={20} aria-hidden />
            <span {...stylex.props(styles.label)}>{name}</span>
          </Magnetic>
        </NavLink>
      ))}
    </nav>
    <div {...stylex.props(styles.account)}>
      <PasskeyButton />
      <LogoutButton />
    </div>
  </aside>
);
