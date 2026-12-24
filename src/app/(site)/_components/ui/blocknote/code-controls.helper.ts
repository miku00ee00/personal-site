import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";

import { createCodeIcon } from "./code-icon.helper";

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
  const code = source.querySelector("code")?.textContent ?? "";
  if (button.dataset.codeAction === "copy") {
    try {
      await navigator.clipboard.writeText(code);
      button.replaceChildren(
        createCodeIcon("check"),
        document.createTextNode(copy.copied),
      );
    } catch {
      button.replaceChildren(
        createCodeIcon("copy"),
        document.createTextNode(copy.copyFailed),
      );
    }
    setTimeout(() => {
      button.replaceChildren(
        createCodeIcon("copy"),
        document.createTextNode(copy.copy),
      );
    }, 1600);
    return;
  }
  const diagram = root.querySelector<HTMLButtonElement>("[data-code-diagram]");
  const image = diagram?.querySelector("img");
  if (!diagram || !image) return;
  source.hidden = !source.hidden;
  diagram.hidden = !source.hidden;
  button.replaceChildren(createCodeIcon(source.hidden ? "code" : "diagram"));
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

export function showDiagramError(target: EventTarget | null) {
  if (!(target instanceof HTMLImageElement)) return;
  const notice = target
    .closest("[data-code-surface]")
    ?.querySelector<HTMLElement>("[data-code-error]");
  if (notice) notice.hidden = false;
}

const copy = defaultDictionary.editor.code;
