import {
  startAuthentication,
  WebAuthnAbortService,
} from "@simplewebauthn/browser";
import * as stylex from "@stylexjs/stylex";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";

import {
  authenticateToken,
  authenticatePasskey,
  beginPasskeyLogin,
  logout,
} from "#lib/server/actions/visitor.actions";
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
  error: { color: ansi.red },
});

type Props = Readonly<{
  admin: boolean;
  passkey: boolean;
  close: (message?: string) => void;
}>;

export const Login = ({ admin, passkey, close }: Props) => {
  const [password, setPassword] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const field = useRef<HTMLInputElement>(null);
  const active = useRef(true);
  const isActive = () => active.current;
  const cancel = () => {
    active.current = false;
    if (field.current) field.current.value = "";
    WebAuthnAbortService.cancelCeremony();
    close();
  };
  const run = (method: "token" | "passkey" | "logout") => {
    if (pending) return;
    const token = field.current?.value ?? "";
    if (field.current) field.current.value = "";
    setError("");
    start(async () => {
      try {
        if (method === "logout") {
          await logout();
          if (active.current) close("Signed out.");
          return;
        }
        let success;
        if (method === "passkey") {
          const optionsJSON = await beginPasskeyLogin();
          if (!isActive()) return;
          if (!optionsJSON) {
            setError("No passkey available. Use your access token.");
            return;
          }
          const response = await startAuthentication({ optionsJSON });
          if (!isActive()) return;
          success = await authenticatePasskey(optionsJSON.challenge, response);
        } else {
          success = await authenticateToken(token);
        }
        if (!isActive()) return;
        if (success) close("Authentication successful. Welcome back, admin.");
        else {
          setPassword(false);
          setError("Login incorrect");
        }
      } catch {
        if (active.current)
          setError(
            method === "passkey"
              ? "Passkey sign-in canceled or unavailable."
              : "Request failed. Try again.",
          );
      }
    });
  };
  const usePasskey = useEffectEvent(() => run("passkey"));
  const escape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" || (event.ctrlKey && event.key === "c")) {
      event.preventDefault();
      cancel();
    }
  });
  useEffect(() => {
    active.current = true;
    const key = (event: KeyboardEvent) => escape(event);
    window.addEventListener("keydown", key);
    const timer =
      passkey && !admin ? window.setTimeout(() => usePasskey(), 0) : undefined;
    return () => {
      active.current = false;
      clearTimeout(timer);
      window.removeEventListener("keydown", key);
    };
  }, [passkey, admin]);
  useLayoutEffect(() => {
    if (!pending) field.current?.focus({ preventScroll: true });
  }, [password, pending]);
  return (
    <form
      aria-busy={pending}
      {...stylex.props(common.scroll, styles.console)}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending || admin) return;
        if (password) run("token");
        else if (field.current?.value.trim() === "admin") {
          setError("");
          setPassword(true);
        } else {
          if (field.current) field.current.value = "";
          setError("Login incorrect");
        }
      }}
    >
      <p {...stylex.props(common.dim)}>NestOS tty1</p>
      {error && (
        <p role="alert" {...stylex.props(styles.error)}>
          {error}
        </p>
      )}
      {admin ? (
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
        {admin ? (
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
