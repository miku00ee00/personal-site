import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";

import { useRequiredContext } from "#hooks/required-context.hook";
import { SiteContext } from "#site/components/site-context.const";

import { desk } from "./reading-desk.style";
import { SocialLinks } from "./social-links.component";

export function Intro({ description }: Readonly<{ description?: ReactNode }>) {
  const site = useRequiredContext(SiteContext);
  return (
    <section aria-label="Introduction" {...stylex.props(desk.intro)}>
      <p {...stylex.props(desk.eyebrow)}>
        <span {...stylex.props(desk.wave)} aria-hidden="true">
          👋
        </span>
        {site.greeting}
      </p>
      <h1 tabIndex={-1} {...stylex.props(desk.title)}>
        I’m <span {...stylex.props(desk.name)}>{site.name}.</span>
      </h1>
      <p {...stylex.props(desk.role)}>{site.role}</p>
      {description ?? <p {...stylex.props(desk.body)}>{site.introduction}</p>}
      <SocialLinks />
    </section>
  );
}
