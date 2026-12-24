"use client";

import { startAuthentication } from "@simplewebauthn/browser";
import * as stylex from "@stylexjs/stylex";
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound } from "lucide-react";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { finishPasskeyLogin, login } from "#lib/server/actions/auth.actions";
import { beginPasskeyLogin } from "#lib/server/actions/visitor.actions";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";
import ThemeToggle from "#site/components/theme/theme-toggle.component";
import Button from "#site/components/ui/button.component";
import IconButton from "#site/components/ui/icon-button.component";
import Input from "#site/components/ui/input.component";
import { Magnetic } from "#site/components/ui/magnetic.component";
import { color } from "#site/design/tokens/color.stylex";
import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

const SIGN_IN_ERROR = "Could not sign in. Please try again.";

const styles = stylex.create({
  main: {
    placeSelf: "center",
    width: "min(404px, 100% - 56px)",
  },
  title: {
    marginTop: 0,
    marginBottom: space.lg,
    fontFamily: font.handwritten,
    fontSize: "clamp(38px, 12vw, 60px)",
    fontWeight: font.regular,
    lineHeight: 1.25,
    letterSpacing: "-0.035em",
  },
  layout: {
    minHeight: "100dvh",
    display: "grid",
    gridTemplateRows: "minmax(80px, 1fr) auto minmax(80px, 1fr)",
    gridTemplateColumns: "minmax(0, 1fr)",
    backgroundImage: `radial-gradient(ellipse at 50% 44%, ${color.warmGlow}, ${color.warmWash} 36%, transparent 70%), radial-gradient(${color.texture} 0.6px, transparent 0.6px)`,
    backgroundSize: "min(1150px, 125vw) 100%, 5px 5px",
    backgroundPosition: "center, left top",
    backgroundRepeat: "no-repeat, repeat",
  },
  toolbar: {
    alignSelf: "start",
    height: shape.header,
    paddingInline: { default: space.xl, [media.phone]: space.md },
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  home: {
    display: "inline-flex",
    alignItems: "center",
    gap: space.xs,
    minHeight: shape.touch,
    color: { default: color.text, ":hover": color.secondary },
    fontFamily: font.mono,
    fontSize: { default: font.bodySize, [media.phone]: font.small },
    textDecoration: "none",
    outlineOffset: space.xxs,
  },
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
      transitionDuration: { default: motionToken.normal, [media.reduce]: "0s" },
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
      const { error } = await login(token);
      toast.error(error);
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
      if (!(await finishPasskeyLogin(optionsJSON.challenge, response)))
        toast.error(SIGN_IN_ERROR);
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
          id="admin-token"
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

export default function SignIn() {
  return (
    <div {...stylex.props(styles.layout)}>
      <header {...stylex.props(styles.toolbar)}>
        <a href={ROUTES.HOME} {...stylex.props(styles.home)}>
          <Magnetic>
            <ArrowLeft size={17} aria-hidden />
            {defaultDictionary.errorPage.backHome}
          </Magnetic>
        </a>
        <ThemeToggle />
      </header>
      <main {...stylex.props(styles.main)}>
        <h1 {...stylex.props(styles.title)}>Welcome back.</h1>
        <LoginForm />
      </main>
    </div>
  );
}
