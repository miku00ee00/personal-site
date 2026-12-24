import * as stylex from "@stylexjs/stylex";
import { LogOut } from "lucide-react";
import { useTransition } from "react";

import { logoutAndRedirect } from "#lib/server/actions/auth.actions";
import { logout } from "#lib/server/actions/visitor.actions";
import { ROUTES } from "#lib/shared/routes/routes.const";
import Button from "#site/components/ui/button.component";
import { color } from "#site/design/tokens/color.stylex";
const styles = stylex.create({
  button: { color: color.dangerText, paddingInline: "10px", fontSize: "16px" },
});
export default function LogoutButton({
  xstyle,
  labelStyle,
  onBeforeLogout,
}: {
  xstyle?: stylex.StyleXStyles;
  labelStyle?: stylex.StyleXStyles;
  onBeforeLogout?: () => boolean;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <form
      action={logoutAndRedirect}
      onSubmit={(event) => {
        event.preventDefault();
        if (onBeforeLogout?.() === false) return;
        startTransition(async () => {
          await logout();
          // End the document lifetime so previously viewed dashboard DOM is discarded.
          window.location.replace(ROUTES.AUTH);
        });
      }}
    >
      <Button
        type="submit"
        variant="ghost"
        aria-label="Logout"
        loading={pending}
        title="Logout"
        xstyle={[styles.button, xstyle]}
      >
        <LogOut size={18} aria-hidden />
        <span {...stylex.props(labelStyle)}>Logout</span>
      </Button>
    </form>
  );
}
