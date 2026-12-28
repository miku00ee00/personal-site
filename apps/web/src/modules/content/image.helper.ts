import type { CmsBlock } from "./blocknote.schema";

type ImageProps = NonNullable<Extract<CmsBlock, { type?: "image" }>["props"]>;

export function* documentImages(
  blocks: readonly CmsBlock[],
): Generator<{ url: string; props: ImageProps }> {
  for (const { type, props, children } of blocks) {
    if (type === "image" && props?.url && /^https?:\/\//iu.test(props.url)) {
      yield { url: props.url, props };
    }
    if (children) yield* documentImages(children);
  }
}

export const imageRatio = (width?: number, height?: number) =>
  width && height ? `${width} / ${height}` : "4 / 3";
