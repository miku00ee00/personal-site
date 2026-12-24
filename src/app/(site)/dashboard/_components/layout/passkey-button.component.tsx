"use client";
import { sendSignal, startRegistration } from "@simplewebauthn/browser";
import * as stylex from "@stylexjs/stylex";
import { KeyRound } from "lucide-react";
import { useEffect, useTransition } from "react";
import { toast } from "sonner";

import {
  finishRegistration,
  managePasskey,
  revokePasskey,
} from "#lib/server/actions/auth.actions";
import Button from "#site/components/ui/button.component";
import { color } from "#site/design/tokens/color.stylex";
import { space } from "#site/design/tokens/layout.stylex";

import { styles } from "./dashboard-nav.style";

const CONFIRMATION_ID = "revoke-passkey";
const confirmation = stylex.create({
  toast: { flexWrap: "wrap", justifyContent: "flex-end" },
  content: { width: "100%" },
  button: { minHeight: "36px", paddingInline: space.xs },
  revoke: { color: color.dangerText },
});

const revoke = async (id: string, domain: string) => {
  try {
    if (!(await revokePasskey(id))) {
      toast.error("This passkey has already been removed.");
      return;
    }
    void sendSignal({
      signalName: "unknownCredential",
      rpID: domain,
      credentialID: id,
    }).catch(() => undefined);
    toast.success("Passkey revoked.");
  } catch {
    toast.error("Could not revoke this passkey. Try again.");
  }
};

const PasskeyButton = () => {
  const [pending, run] = useTransition();

  useEffect(
    () => () => {
      toast.dismiss(CONFIRMATION_ID);
    },
    [],
  );

  const manage = async () => {
    try {
      const key = await managePasskey();
      if (key.id !== undefined) {
        toast(`Revoke the passkey for ${key.domain}?`, {
          id: CONFIRMATION_ID,
          duration: 12000,
          description: "You’ll need your access token to sign in.",
          cancel: { label: "Cancel", onClick: () => undefined },
          action: {
            label: "Revoke",
            onClick: () => run(() => revoke(key.id, key.domain)),
          },
          classNames: {
            toast: stylex.props(confirmation.toast).className,
            content: stylex.props(confirmation.content).className,
            cancelButton: stylex.props(confirmation.button).className,
            actionButton: stylex.props(confirmation.button, confirmation.revoke)
              .className,
          },
        });
        return;
      }
      const response = await startRegistration({
        optionsJSON: key.optionsJSON,
      });
      if (await finishRegistration(key.optionsJSON.challenge, response))
        toast.success("Passkey added.");
      else toast.error("Could not add this passkey.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <Button
      variant="ghost"
      aria-label="Manage passkey"
      title="Manage passkey"
      xstyle={styles.link}
      loading={pending}
      onClick={() => run(manage)}
    >
      <KeyRound size={18} aria-hidden />
      <span {...stylex.props(styles.label)}>Passkey</span>
    </Button>
  );
};

export default PasskeyButton;
