import type { TerminalMessage } from "#modules/routes/terminal/frame-messages.schema";

export const sendToDesk = (message: TerminalMessage) => {
  window.parent.postMessage(message, window.location.origin);
};

export const shutdown = () => sendToDesk({ type: "terminal:shutdown" });

export const reportBirdWin = () => {
  // Closing the desk's modal refocuses the iframe, but drops its inner keyboard target.
  const active = globalThis.document.activeElement;
  if (active instanceof HTMLElement && active.ownerDocument.hasFocus()) {
    globalThis.addEventListener(
      "focus",
      () => active.focus({ preventScroll: true }),
      { once: true },
    );
  }
  sendToDesk({ type: "terminal:bird-won" });
};
