import { ServerBlockNoteEditor } from "@blocknote/server-util";
import { expect, test, vi } from "vitest";

import { getDocument } from "#modules/browser";
import type { BlockDocument } from "#modules/content/document.schema";

import { withImageSizes } from "./image-sizes.browser";

const url = "https://example.org/site.webp";
const content: BlockDocument = [
  {
    type: "paragraph",
    children: [{ type: "image", props: { url, previewWidth: 200 } }],
  },
  { type: "image", props: { url, intrinsicWidth: 10, intrinsicHeight: 20 } },
];

test("save waits for embeds, updates reused URLs and preserves editor state", async () => {
  await ServerBlockNoteEditor.create()._withJSDOM(async () => {
    const root = getDocument().createElement("div");
    const block = getDocument().createElement("div");
    block.dataset.contentType = "image";
    const image = getDocument().createElement("img");
    image.src = url;
    image.decode = async () => {
      Object.defineProperties(image, {
        naturalWidth: { value: 800 },
        naturalHeight: { value: 600 },
      });
    };
    block.append(image);
    root.append(block);
    const saved = await withImageSizes(content, root);
    const size = { intrinsicWidth: 800, intrinsicHeight: 600 };
    expect(saved[0].children?.[0].props).toEqual({
      url,
      previewWidth: 200,
      ...size,
    });
    expect(saved[1].props).toEqual({ url, ...size });
    expect(content[0].children?.[0].props).toEqual({ url, previewWidth: 200 });
    expect(content[1].props).toEqual({
      url,
      intrinsicWidth: 10,
      intrinsicHeight: 20,
    });
  });
});

test("a stalled host cannot hold the save open or erase known dimensions", async () => {
  await ServerBlockNoteEditor.create()._withJSDOM(async () => {
    const root = getDocument().createElement("div");
    root.innerHTML = `<div data-content-type="image"><img src="${url}"></div>`;
    const image = root.querySelector("img")!;
    image.decode = () => new Promise(() => {});
    vi.useFakeTimers();
    try {
      const saving = withImageSizes(content, root);
      await vi.advanceTimersByTimeAsync(3000);
      expect(await saving).toEqual(content);
    } finally {
      vi.useRealTimers();
    }
  });
});
