export type IdleSession = { wake: () => void };

// Capture wake-up input before Tree shortcuts or the shell can act on it.
export const watchIdle = (
  target: EventTarget,
  change: (session?: IdleSession) => void,
) => {
  const abort = new AbortController();
  const { signal } = abort;
  let session: IdleSession | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let motion: ReturnType<typeof setTimeout> | undefined;

  const reset = () => {
    clearTimeout(timer);
    clearTimeout(motion);
    motion = undefined;
    if (session) change(undefined);
    session = undefined;
    timer = setTimeout(() => {
      session = { wake: reset };
      change(session);
    }, 60_000);
  };
  const activity = (event: Event) => {
    if (!session) {
      reset();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type === "pointermove") {
      // A click or tap often begins with a pointer move. Keep the overlay through that click.
      motion ??= setTimeout(reset, 150);
    } else if (event.type === "pointerdown") {
      clearTimeout(motion);
      motion = undefined;
    } else {
      reset();
    }
  };
  for (const type of [
    "keydown",
    "beforeinput",
    "pointerdown",
    "pointermove",
    "pointercancel",
    "contextmenu",
    "click",
    "wheel",
  ]) {
    target.addEventListener(type, activity, {
      capture: true,
      passive: false,
      signal,
    });
  }
  reset();
  return () => {
    abort.abort();
    clearTimeout(timer);
    clearTimeout(motion);
  };
};
