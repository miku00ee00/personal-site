import { copyText } from "#modules/browser";
import { defaultDictionary } from "#modules/dictionary";

import { createCodeIcon } from "./code-icon.helper";

const updateWrapButton = (pre: Element) => {
  const button = pre
    .closest("[data-code-surface]")
    ?.querySelector<HTMLButtonElement>('[data-code-action="wrap"]');
  if (!button) return;
  button.hidden =
    !pre.clientWidth ||
    (button.getAttribute("aria-pressed") !== "true" &&
      pre.scrollWidth <= pre.clientWidth);
};

export async function activateCodeControl(
  target: EventTarget | null,
  previewUrl?: (source: string) => string,
) {
  if (!(target instanceof Element)) return;
  const button = target.closest<HTMLButtonElement>("button[data-code-action]");
  const root = button?.closest<HTMLElement>("[data-code-surface]");
  if (!button || !root) return;
  const source = root.querySelector<HTMLElement>("[data-code-source]");
  if (!source) return;
  if (button.dataset.codeAction === "wrap") {
    const wrap = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(wrap));
    source.toggleAttribute("data-wrap", wrap);
    // Unwrapping after a resize may leave the pre's dimensions unchanged.
    const pre = source.querySelector("pre");
    if (!wrap && pre) updateWrapButton(pre);
    return;
  }
  const page = button.ownerDocument;
  const code = source.querySelector("code")?.textContent ?? "";
  if (button.dataset.codeAction === "copy") {
    try {
      await copyText(code);
      button.replaceChildren(createCodeIcon(page, "check"), copy.copied);
    } catch {
      button.replaceChildren(createCodeIcon(page, "copy"), copy.copyFailed);
    }
    setTimeout(() => {
      button.replaceChildren(createCodeIcon(page, "copy"), copy.copy);
    }, 1600);
    return;
  }
  const diagram = root.querySelector<HTMLButtonElement>("[data-code-diagram]");
  const image = diagram?.querySelector("img");
  if (!diagram || !image) return;
  source.hidden = !source.hidden;
  diagram.hidden = !source.hidden;
  button.replaceChildren(
    createCodeIcon(page, source.hidden ? "code" : "diagram"),
  );
  button.title = source.hidden ? copy.showCode : copy.showDiagram;
  button.setAttribute("aria-label", button.title);
  button.setAttribute("aria-pressed", String(!source.hidden));
  if (source.hidden) {
    const url = previewUrl?.(code) ?? diagram.dataset.src;
    if (!url) return;
    image.src = url;
    diagram.dataset.src = url;
    const notice = root.querySelector<HTMLElement>("[data-code-error]");
    if (notice) notice.hidden = true;
  }
}

export const observeCodeOverflow = (element: HTMLElement) => {
  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) updateWrapButton(target);
  });
  for (const pre of element.querySelectorAll("[data-code-source] pre"))
    observer.observe(pre);
  return () => observer.disconnect();
};

export function showDiagramError(target: EventTarget | null) {
  if (!(target instanceof HTMLImageElement)) return;
  const notice = target
    .closest("[data-code-surface]")
    ?.querySelector<HTMLElement>("[data-code-error]");
  if (notice) notice.hidden = false;
}

const copy = defaultDictionary.editor.code;
