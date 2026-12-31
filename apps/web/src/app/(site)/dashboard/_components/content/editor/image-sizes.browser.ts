import type { BlockDocument } from "#modules/content/document.schema";

// Use the editor's requests, including cross-origin images. A stalled host must not block saving.
export const withImageSizes = async (
  content: BlockDocument,
  root: HTMLElement | null,
) => {
  const images = new Map<string, HTMLImageElement>();
  for (const image of root?.querySelectorAll<HTMLImageElement>(
    '[data-content-type="image"] img[src]',
  ) ?? []) {
    const url = image.getAttribute("src");
    if (url) images.set(url, image);
  }
  if (!images.size) return content;

  const pending = Array.from(images.values()).filter(
    (image) => !image.complete,
  );
  if (pending.length) {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      Promise.allSettled(pending.map((image) => image.decode())),
      new Promise<void>((resolve) => {
        timeout = setTimeout(resolve, 3000);
      }),
    ]);
    clearTimeout(timeout);
  }
  const snapshot = structuredClone(content);
  const measure = (blocks: BlockDocument) => {
    for (const { type, props, children } of blocks) {
      if (children) measure(children);
      if (type !== "image" || !props?.url || !/^https?:\/\//iu.test(props.url))
        continue;
      const image = images.get(props.url);
      if (!image?.naturalWidth || !image.naturalHeight) continue;
      Object.assign(props, {
        intrinsicWidth: image.naturalWidth,
        intrinsicHeight: image.naturalHeight,
      });
    }
  };
  measure(snapshot);
  return snapshot;
};
