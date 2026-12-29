import * as stylex from "@stylexjs/stylex";

import { defaultDictionary } from "#modules/dictionary";

import { codeStyles as styles } from "./code-block.style";
import { createCodeIcon } from "./code-icon.helper";
import { isPlantUml, plantUmlUrl } from "./plantuml.helper";

export function createCodeSurface(
  pre: HTMLElement,
  language: string,
  source: string,
  {
    showSource = !source,
    articleLanguage,
  }: Readonly<{
    showSource?: boolean;
    articleLanguage?: string;
  }> = {},
) {
  const page = pre.ownerDocument;
  const root = page.createElement("div");
  root.setAttribute("data-code-surface", "");
  const article = articleLanguage !== undefined;
  root.className =
    stylex.props(styles.root, article && styles.article).className ?? "";
  const toolbar = page.createElement("div");
  toolbar.contentEditable = "false";
  toolbar.className =
    stylex.props(styles.toolbar, article && styles.articleToolbar).className ??
    "";
  const label = page.createElement("span");
  label.textContent = articleLanguage ?? (language || "text");
  label.className = stylex.props(styles.language).className ?? "";
  toolbar.append(label);
  const button = (
    action: string,
    icon: "copy" | "code" | "diagram" | "wrap",
    title: string,
    text?: string,
  ) => {
    const node = page.createElement("button");
    node.type = "button";
    node.dataset.codeAction = action;
    node.append(createCodeIcon(page, icon));
    if (text) node.append(text);
    node.title = title;
    node.setAttribute("aria-label", title);
    node.className =
      stylex.props(styles.button, article && styles.articleButton).className ??
      "";
    toolbar.append(node);
    return node;
  };
  if (article) {
    const wrap = button("wrap", "wrap", copy.wrapLabel);
    wrap.setAttribute("aria-pressed", "false");
    wrap.hidden = true;
  }
  button("copy", "copy", copy.copyLabel, copy.copy);
  const sourceView = page.createElement("div");
  sourceView.setAttribute("data-code-source", "");
  sourceView.append(pre);
  root.append(toolbar, sourceView);
  if (isPlantUml(language)) {
    const toggle = button(
      "toggle",
      showSource ? "diagram" : "code",
      showSource ? copy.showDiagram : copy.showCode,
    );
    toggle.setAttribute("aria-pressed", String(showSource));
    const diagram = page.createElement("button");
    diagram.type = "button";
    diagram.contentEditable = "false";
    diagram.setAttribute("data-code-diagram", "");
    diagram.setAttribute("data-viewer-trigger", "");
    const url = plantUmlUrl(source);
    diagram.setAttribute("data-src", url);
    diagram.setAttribute("data-alt", copy.diagram);
    diagram.setAttribute("aria-label", copy.preview);
    diagram.className = stylex.props(styles.diagram).className ?? "";
    const image = page.createElement("img");
    image.src = url;
    image.alt = copy.diagram;
    image.setAttribute("loading", "lazy");
    image.className = stylex.props(styles.image).className ?? "";
    diagram.append(image);
    const notice = page.createElement("p");
    notice.setAttribute("data-code-error", "");
    notice.textContent = copy.failed;
    notice.className = stylex.props(styles.notice).className ?? "";
    notice.hidden = true;
    root.append(diagram, notice);
    sourceView.hidden = !showSource;
    diagram.hidden = showSource;
  }
  return { root, label, sourceView };
}

const copy = defaultDictionary.editor.code;
