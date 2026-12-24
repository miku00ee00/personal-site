"use client";
import * as stylex from "@stylexjs/stylex";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import Button from "#components/ui/button.component";
import IconButton from "#components/ui/icon-button.component";
import Input from "#components/ui/input.component";
import { color } from "#design/tokens/color.stylex";
import { media, shape, space } from "#design/tokens/layout.stylex";
import { motionToken } from "#design/tokens/motion.stylex";
import { font } from "#design/tokens/typography.stylex";
import { login } from "#lib/server/actions/auth.actions";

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
  submit: {
    alignSelf: "flex-end",
    paddingRight: 0,
    fontFamily: font.mono,
    fontSize: font.navigation,
    color: { default: color.text, ":hover": color.secondary },
  },
});

const LoginForm = () => {
  const [visible, setVisible] = useState(false);
  const [pending, startTransition] = useTransition();

  const handleSubmit = (form: FormData) => {
    setVisible(false);
    startTransition(async () => {
      const token = form.get("token");
      if (typeof token === "string") {
        const { error } = await login(token);
        toast.error(error);
      }
    });
  };

  return (
    <form action={handleSubmit} {...stylex.props(styles.form)}>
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
      <Button type="submit" loading={pending} xstyle={styles.submit}>
        Sign in
        {!pending && <ArrowRight size={19} aria-hidden />}
      </Button>
    </form>
  );
};

export default LoginForm;
