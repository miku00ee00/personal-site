import { getWindow, getDocument, onWindowEvent } from "#modules/browser";
import type { TerminalMessage } from "#modules/routes/terminal/frame-messages.schema";

export const sendToDesk = (message: TerminalMessage) => {
  const { location, parent } = getWindow();
  parent.postMessage(message, location.origin);
};

export const shutdown = () => sendToDesk({ type: "terminal:shutdown" });

export const reportBirdWin = () => {
  // Closing the desk's modal refocuses the iframe, but drops its inner keyboard target.
  const active = getDocument().activeElement;
  if (active instanceof HTMLElement && active.ownerDocument.hasFocus()) {
    onWindowEvent("focus", () => active.focus({ preventScroll: true }), {
      once: true,
    });
  }
  sendToDesk({ type: "terminal:bird-won" });
};
