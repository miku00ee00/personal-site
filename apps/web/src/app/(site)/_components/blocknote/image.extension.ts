import { defaultBlockSpecs } from "@blocknote/core";

import { imageConfig } from "#modules/content/blocknote.schema";
import { imageRatio } from "#modules/content/image.helper";

const base = defaultBlockSpecs.image;

const render: typeof base.implementation.render = function (block, editor) {
  const view = base.implementation.render.call(this, block, editor);
  const image = view.dom.querySelector("img");
  if (!image || !("dataset" in view.dom)) return view;
  const { intrinsicWidth, intrinsicHeight } = view.dom.dataset;
  const width = Number(intrinsicWidth);
  const height = Number(intrinsicHeight);
  if (width && height) {
    image.width = width;
    image.height = height;
  }
  // Preserve the frame even if an external URL changes dimensions.
  image.style.setProperty("--cms-image-ratio", imageRatio(width, height));
  // BlockNote's fit-content wrapper collapses before the image loads.
  const wrapper = image.closest<HTMLElement>(".bn-file-block-content-wrapper");
  if (wrapper && !block.props.previewWidth)
    wrapper.style.width = width ? `${width}px` : "100%";
  return view;
};

export const imageBlock = {
  ...base,
  config: imageConfig,
  implementation: { ...base.implementation, render },
};
