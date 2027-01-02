"use client";

import {
  startAuthentication,
  WebAuthnAbortService,
} from "@simplewebauthn/browser";
import * as stylex from "@stylexjs/stylex";
import { useAtom } from "jotai";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";

import {
  authenticateToken,
  authenticatePasskey,
  beginPasskeyLogin,
  logout,
} from "#/actions/auth.actions";
import { useRequiredContext } from "#hooks/required-context.hook";
import { onWindowEvent } from "#modules/browser";
import { AuthContext } from "#terminal/components/auth-context.const";
import { Header } from "#terminal/components/header/header.component";
import { passkeyLoginAtom } from "#terminal/components/navigation/navigation.atom";
import { useTerminalNavigation } from "#terminal/components/navigation/navigation.hook";
import { common } from "#terminal/design/common.style";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

const styles = stylex.create({
  console: { paddingTop: "0.5em", minHeight: 0 },
  actions: { gap: "2ch", flexWrap: "wrap", marginTop: "0.75em" },
  field: {
    width: "100%",
    flexGrow: "1",
    flexShrink: "1",
    flexBasis: "0%",
    minWidth: 0,
  },
  label: { whiteSpace: "pre" },
  secret: {
    color: "transparent",
    caretColor: "transparent",
    backgroundImage: {
      default: null,
      ":focus": `linear-gradient(${ansi.text}, ${ansi.text})`,
    },
    backgroundSize: "1ch 1.1em",
    backgroundPosition: "left center",
    backgroundRepeat: "no-repeat",
    "::selection": { backgroundColor: "transparent", color: "transparent" },
  },
});

const LoginForm = () => {
  const authenticated = useRequiredContext(AuthContext);
  const terminal = useTerminalNavigation();
  const [passkey, setPasskey] = useAtom(passkeyLoginAtom);
  const [password, setPassword] = useState(false);
  const [pending, start] = useTransition();
  const field = useRef<HTMLInputElement>(null);
  const active = useRef(true);
  const isActive = () => active.current;
  const cancel = () => {
    active.current = false;
    if (field.current) field.current.value = "";
    WebAuthnAbortService.cancelCeremony();
    setPasskey(false);
    terminal.close();
  };
  const run = (method: "token" | "passkey" | "logout") => {
    if (pending) return;
    const token = field.current?.value ?? "";
    if (field.current) field.current.value = "";
    start(async () => {
      try {
        if (method === "logout") {
          await logout();
          terminal.restartSession();
          return;
        }
        let success;
        if (method === "passkey") {
          const optionsJSON = await beginPasskeyLogin();
          if (!isActive()) return;
          if (!optionsJSON) {
            toast.error("No passkey available. Use your access token.");
            return;
          }
          const response = await startAuthentication({ optionsJSON });
          if (!isActive()) return;
          success = await authenticatePasskey(optionsJSON.challenge, response);
        } else {
          success = await authenticateToken(token);
        }
        if (success) terminal.restartSession();
        else if (isActive()) {
          setPassword(false);
          toast.error("Login incorrect");
        }
      } catch {
        if (active.current)
          toast.error(
            method === "passkey"
              ? "Passkey sign-in canceled or unavailable."
              : "Request failed. Try again.",
          );
      }
    });
  };
  const startPasskey = useEffectEvent(() => run("passkey"));
  const escape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" || (event.ctrlKey && event.key === "c")) {
      event.preventDefault();
      cancel();
    }
  });
  useEffect(() => {
    active.current = true;
    const key = (event: KeyboardEvent) => escape(event);
    const offKeydown = onWindowEvent("keydown", key);
    const timer =
      passkey && !authenticated ? setTimeout(startPasskey, 0) : undefined;
    return () => {
      active.current = false;
      clearTimeout(timer);
      offKeydown();
    };
  }, [passkey, authenticated]);
  useLayoutEffect(() => {
    if (!pending) field.current?.focus({ preventScroll: true });
  }, [password, pending]);
  return (
    <form
      aria-busy={pending}
      {...stylex.props(common.scroll, styles.console)}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending || authenticated) return;
        if (password) run("token");
        else if (field.current?.value.trim() === "admin") {
          setPassword(true);
        } else {
          if (field.current) field.current.value = "";
          toast.error("Login incorrect");
        }
      }}
    >
      <p {...stylex.props(common.dim)}>NestOS tty1</p>
      {authenticated ? (
        <p>Signed in as admin.</p>
      ) : (
        <>
          {password && <p>nest login: admin</p>}
          <label {...stylex.props(common.row, styles.label)}>
            {password ? "Access token: " : "nest login: "}
            <input
              key={password ? "token" : "user"}
              ref={field}
              type={password ? "password" : "text"}
              autoCapitalize="none"
              autoComplete={password ? "current-password" : "username"}
              placeholder={password ? "" : "admin"}
              spellCheck={false}
              readOnly={pending}
              {...stylex.props(
                common.input,
                styles.field,
                password && styles.secret,
              )}
            />
          </label>
        </>
      )}
      <div {...stylex.props(common.row, styles.actions)}>
        {authenticated ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => run("logout")}
            {...stylex.props(common.control, common.green)}
          >
            Logout
          </button>
        ) : (
          <>
            <button
              type="submit"
              disabled={pending}
              {...stylex.props(common.control, common.green)}
            >
              {password ? "Sign in" : "Continue"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run("passkey")}
              {...stylex.props(common.control, common.blue)}
            >
              Passkey
            </button>
          </>
        )}
        <button
          type="button"
          onClick={cancel}
          {...stylex.props(common.control, common.dim)}
        >
          [Esc] Back
        </button>
        {pending && <span>Working…</span>}
      </div>
    </form>
  );
};

export default function Page() {
  const { bfcacheId } = useRouter();
  return (
    <>
      <Header title="login" />
      <LoginForm key={bfcacheId} />
    </>
  );
}
