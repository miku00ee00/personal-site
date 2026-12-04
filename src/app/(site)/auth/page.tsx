import * as stylex from "@stylexjs/stylex";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { color, font, shape, space } from "#design/tokens.stylex";
// oxlint-disable-next-line no-restricted-imports -- Sign-in checks the existing admin session before displaying the form.
import { hasAdminSession } from "#lib/server/auth/session.service";

import { RouteReady } from "../_components/layout/route-ready.component";
import TokenForm from "./_components/token-form.component";
export const metadata = { robots: { index: false } };

const styles = stylex.create({
  page: {
    minHeight: `calc(100dvh - ${shape.header})`,
    display: "grid",
    placeItems: "center",
    padding: space.lg,
    backgroundColor: color.canvas,
    color: color.text,
  },
  card: {
    width: "100%",
    maxWidth: "400px",
    padding: space.xl,
    borderRadius: shape.card,
    backgroundColor: color.surface,
    borderWidth: shape.fine,
    borderStyle: "solid",
    borderColor: color.line,
    display: "flex",
    flexDirection: "column",
    gap: space.lg,
  },
  title: { fontSize: font.heading, fontWeight: font.semibold },
});
async function AuthContent() {
  if (await hasAdminSession()) redirect("/dashboard/posts");
  return (
    <RouteReady href="/auth">
      <TokenForm />
    </RouteReady>
  );
}
export default function AuthPage() {
  return (
    <div {...stylex.props(styles.page)}>
      <section {...stylex.props(styles.card)}>
        <h1 tabIndex={-1} {...stylex.props(styles.title)}>
          Welcome back
        </h1>
        <Suspense fallback={<p>Loading…</p>}>
          <AuthContent />
        </Suspense>
      </section>
    </div>
  );
}
