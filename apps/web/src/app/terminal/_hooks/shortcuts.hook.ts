import { useEffectEvent, useLayoutEffect } from "react";

import { onWindowEvent } from "#modules/browser";

type Shortcuts = Readonly<
  Partial<Record<string, (event: KeyboardEvent) => void | false>>
>;

export const useShortcuts = (shortcuts: Shortcuts) => {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey
    )
      return;
    const action = shortcuts[event.key];
    if (action && action(event) !== false) event.preventDefault();
  });
  useLayoutEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event);
    return onWindowEvent("keydown", listener);
  }, []);
};
