"use client";

import { startAuthentication } from "@simplewebauthn/browser";
import * as stylex from "@stylexjs/stylex";
import { ArrowRight, Eye, EyeOff, KeyRound } from "lucide-react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  authenticatePasskey,
  authenticateToken,
  beginPasskeyLogin,
} from "#/actions/auth.actions";
import { ROUTES } from "#modules/routes/routes.const";
import { Button } from "#site/components/ui/button.component";
import { IconButton } from "#site/components/ui/icon-button.component";
import { Input } from "#site/components/ui/input.component";
import { color } from "#site/design/tokens/color.stylex";
import { shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

const SIGN_IN_ERROR = "Could not sign in. Please try again.";

const styles = stylex.create({
  form: { display: "flex", flexDirection: "column", gap: space.lg },
  field: {
    position: "relative",
    "::after": {
      content: '""',
      position: "absolute",
      bottom: 0,
      insetInline: 0,
      height: shape.rule,
      backgroundColor: color.text,
      transformOrigin: "left",
      transform: { default: "scaleX(0)", ":focus-within": "scaleX(1)" },
      transitionProperty: "transform",
      transitionDuration: motionToken.normal,
    },
  },
  input: {
    boxSizing: "border-box",
    borderRadius: 0,
    paddingLeft: "14px",
    paddingRight: shape.touch,
    borderBottomWidth: shape.fine,
    borderBottomStyle: "solid",
    borderBottomColor: color.secondary,
    fontFamily: font.mono,
    fontSize: "16px",
    backgroundColor: "transparent",
    boxShadow: "none",
  },
  reveal: {
    position: "absolute",
    bottom: 0,
    right: 0,
    color: { default: color.secondary, ":hover": color.text },
  },
  actions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  submit: {
    paddingRight: 0,
    fontFamily: font.mono,
    fontSize: font.navigation,
    color: { default: color.text, ":hover": color.secondary },
  },
});

const LoginForm = () => {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<void>) => {
    setVisible(false);
    startTransition(async () => {
      try {
        await action();
      } catch (error) {
        unstable_rethrow(error);
        toast.error(error instanceof Error ? error.message : String(error));
      }
    });
  };

  const signInWithToken = (form: FormData) => {
    const token = form.get("token");
    if (typeof token !== "string") return;
    run(async () => {
      if (await authenticateToken(token))
        router.replace(ROUTES.DASHBOARD.POSTS);
      else toast.error("Invalid token.");
    });
  };

  const signInWithPasskey = () =>
    run(async () => {
      const optionsJSON = await beginPasskeyLogin();
      if (!optionsJSON) {
        toast.error(
          "No passkey for this site. Sign in with your access token.",
        );
        return;
      }
      const response = await startAuthentication({ optionsJSON });
      if (await authenticatePasskey(optionsJSON.challenge, response))
        router.replace(ROUTES.DASHBOARD.POSTS);
      else toast.error(SIGN_IN_ERROR);
    });

  return (
    <form
      action={signInWithToken}
      aria-busy={pending}
      {...stylex.props(styles.form)}
    >
      <div {...stylex.props(styles.field)}>
        <Input
          label="Access token"
          xstyle={styles.input}
          id="auth-token"
          name="token"
          type={visible ? "text" : "password"}
          autoComplete="current-password"
          required
        />
        <IconButton
          aria-label={visible ? "Hide token" : "Show token"}
          onClick={() => setVisible((value) => !value)}
          xstyle={styles.reveal}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </IconButton>
      </div>
      <div {...stylex.props(styles.actions)}>
        <IconButton
          aria-label="Sign in with a passkey"
          title="Sign in with a passkey"
          variant="secondary"
          onClick={signInWithPasskey}
          disabled={pending}
        >
          <KeyRound size={20} aria-hidden />
        </IconButton>
        <Button type="submit" disabled={pending} xstyle={styles.submit}>
          Sign in
          <ArrowRight size={19} aria-hidden />
        </Button>
      </div>
    </form>
  );
};

export default LoginForm;
