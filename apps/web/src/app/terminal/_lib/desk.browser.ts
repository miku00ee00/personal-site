import type { TerminalMessage } from "#lib/shared/terminal/frame-messages.schema";

export const sendToDesk = (message: TerminalMessage) => {
  window.parent.postMessage(message, window.location.origin);
};
