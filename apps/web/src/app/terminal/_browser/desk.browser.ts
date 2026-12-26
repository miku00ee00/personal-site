import type { TerminalMessage } from "#modules/routes/terminal/frame-messages.schema";

export const sendToDesk = (message: TerminalMessage) => {
  window.parent.postMessage(message, window.location.origin);
};

export const shutdown = () => sendToDesk({ type: "terminal:shutdown" });
