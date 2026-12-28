import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { getDocument, onDocumentEvent } from "#modules/browser";

import { MODAL_ANCHOR, MODAL_BOUNDARY } from "./modal.const";
import type {
  Options,
  ModalId,
  ModalEntry,
  ModalContextType,
} from "./modal.type";

export const ModalContext = createContext<ModalContextType | null>(null);

export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error("useModal must be used within a ModalProvider");
  }
  return context;
};

export function useModalStack() {
  const pathname = usePathname();
  const instanceId = useId();
  const nextModal = useRef(0);
  const defaultOptionsRef = useRef<Options>({
    boundary: MODAL_BOUNDARY.VIEWPORT,
    positionAnchor: MODAL_ANCHOR.BODY,
  });
  const previousPathname = useRef(pathname);
  const [modals, setModals] = useState<ModalEntry[]>([]);
  const open = useCallback(
    (content: ReactNode, options?: Partial<Options>) => {
      const page = getDocument();
      const resolvedOptions = {
        ...defaultOptionsRef.current,
        ...options,
      };
      if (resolvedOptions.boundary === MODAL_BOUNDARY.VIEWPORT) {
        page
          .querySelectorAll<HTMLElement>(":popover-open")
          .forEach((popover) => popover.hidePopover());
      }
      const id = `${instanceId}-modal-${++nextModal.current}`;
      const returnFocus = page.activeElement;
      setModals((currentModals) => [
        ...currentModals,
        {
          id,
          content,
          options: resolvedOptions,
          returnFocus,
        },
      ]);
      return id;
    },
    [instanceId],
  );
  const close = useCallback((id?: ModalId) => {
    setModals((currentModals) => {
      if (id) {
        return currentModals.filter((modal) => modal.id !== id);
      }
      return currentModals.slice(0, -1);
    });
  }, []);
  const closeAll = useCallback(() => {
    setModals([]);
  }, []);
  const setDefaultOptions = useCallback((options: Options) => {
    defaultOptionsRef.current = options;
  }, []);
  const activeModal = modals.at(-1);
  useEffect(() => {
    if (!activeModal) return;
    const page = getDocument();
    const layer = page.querySelector<HTMLElement>(
      `[data-modal-layer="${activeModal.id}"]`,
    );
    if (!layer) return;
    const focusableSelector =
      'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]';
    const controls = () =>
      Array.from(layer.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (element) =>
          element.tabIndex >= 0 &&
          !element.closest("[inert]") &&
          !element.matches(":disabled") &&
          element.getClientRects().length > 0,
      );
    if (!layer.contains(page.activeElement)) (controls()[0] ?? layer).focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || page.querySelector("dialog:modal")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close(activeModal.id);
        return;
      }
      if (event.key !== "Tab") return;
      const elements = controls();
      const first = elements[0] ?? layer;
      const last = elements[elements.length - 1] ?? layer;
      if (
        event.shiftKey &&
        (page.activeElement === first || !layer.contains(page.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (page.activeElement === last || !layer.contains(page.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    const unlisten = onDocumentEvent("keydown", handleKeyDown);
    return () => {
      unlisten();
      if (
        activeModal.returnFocus instanceof HTMLElement &&
        activeModal.returnFocus.isConnected
      )
        activeModal.returnFocus.focus();
    };
  }, [close, activeModal]);
  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    closeAll();
  }, [closeAll, pathname]);
  const value = useMemo(
    () => ({
      open,
      close,
      closeAll,
      setDefaultOptions,
      isOpen: modals.length > 0,
    }),
    [close, closeAll, modals.length, open, setDefaultOptions],
  );
  return { modals, close, value };
}
