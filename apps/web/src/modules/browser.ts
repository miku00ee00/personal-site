// BlockNote installs a temporary DOM during server exports. Resolve it per call.
// oxlint-disable-next-line no-restricted-globals
export const isBrowser = () => typeof window !== "undefined";
export const getWindow = () => {
  if (!isBrowser()) throw new Error("A browser window is required.");
  // oxlint-disable-next-line no-restricted-globals
  return window;
};
export const getDocument = () => {
  // oxlint-disable-next-line no-restricted-globals
  if (typeof document === "undefined")
    throw new Error("A DOM document is required.");
  // oxlint-disable-next-line no-restricted-globals
  return document;
};

export const onWindowEvent = <K extends keyof WindowEventMap>(
  type: K,
  listener: (event: WindowEventMap[K]) => void,
  options?: AddEventListenerOptions,
) => {
  const target = getWindow();
  target.addEventListener(type, listener, options);
  return () => target.removeEventListener(type, listener, options);
};

export const onDocumentEvent = <K extends keyof DocumentEventMap>(
  type: K,
  listener: (event: DocumentEventMap[K]) => void,
  options?: AddEventListenerOptions,
) => {
  const target = getDocument();
  target.addEventListener(type, listener, options);
  return () => target.removeEventListener(type, listener, options);
};

export const copyText = (text: string) =>
  getWindow().navigator.clipboard.writeText(text);

// Both the storage getter and its operations can throw in restricted contexts.
const withStorage = <T>(use: (area: Storage) => T) => {
  const view = getWindow();
  try {
    return use(view.localStorage);
  } catch {
    return null;
  }
};

export const storage = {
  getItem: (key: string) => withStorage((area) => area.getItem(key)),
  setItem: (key: string, value: string) => {
    withStorage((area) => area.setItem(key, value));
  },
  removeItem: (key: string) => {
    withStorage((area) => area.removeItem(key));
  },
  subscribe: (key: string, notify: (value: string | null) => void) =>
    onWindowEvent("storage", (event) => {
      // A clear() event resets every preference.
      if (event.key !== null && event.key !== key) return;
      if (withStorage((area) => area === event.storageArea))
        notify(event.newValue);
    }),
};
