"use client";

import * as stylex from "@stylexjs/stylex";

import { common } from "#terminal/design/common.style";

export default function Error({ retry }: Readonly<{ retry: () => void }>) {
  return (
    <button type="button" {...stylex.props(common.control)} onClick={retry}>
      Could not open program. Retry
    </button>
  );
}
