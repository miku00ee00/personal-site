import type { StyleXStyles } from "@stylexjs/stylex";
import type { CSSProperties, ReactNode } from "react";
import type { ValueOf } from "type-fest";

import type { MODAL_BOUNDARY } from "./modal.const";
export type ModalId = string;
export interface Options {
  boundary: ValueOf<typeof MODAL_BOUNDARY>;
  positionAnchor: CSSProperties["positionAnchor"];
  containerStyles?: StyleXStyles;
}
export interface ModalEntry {
  id: ModalId;
  content: ReactNode;
  options: Options;
  returnFocus: Element | null;
}
export interface ModalContextType {
  open: (content: ReactNode, options?: Partial<Options>) => ModalId;
  close: (id?: ModalId) => void;
  closeAll: () => void;
  setDefaultOptions: (options: Options) => void;
  isOpen: boolean;
}
