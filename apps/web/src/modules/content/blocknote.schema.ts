import {
  createImageBlockConfig,
  type DefaultBlockSchema,
  type BlockNoteEditor,
  type PartialBlock,
} from "@blocknote/core";
import type { multiColumnSchema } from "@blocknote/xl-multi-column";

import type { columnLayoutProps } from "./column-layout.schema";

const image = createImageBlockConfig({});
export const imageConfig = {
  ...image,
  propSchema: {
    ...image.propSchema,
    intrinsicWidth: { default: undefined, type: "number" },
    intrinsicHeight: { default: undefined, type: "number" },
  },
} as const;

export const linkCardConfig = {
  type: "linkCard",
  content: "none",
  propSchema: {
    url: { default: "" },
    title: { default: "" },
    description: { default: "" },
    siteName: { default: "" },
    image: { default: "" },
    icon: { default: "" },
  },
} as const;
export type LinkCardProps = Readonly<{
  url: string;
  title: string;
  description: string;
  siteName: string;
  image: string;
  icon: string;
}>;

type CmsBlockSchema = Omit<DefaultBlockSchema, "image"> &
  Omit<typeof multiColumnSchema.blockSchema, "columnList"> & {
    columnList: {
      type: "columnList";
      content: "none";
      propSchema: typeof columnLayoutProps;
    };
    image: typeof imageConfig;
    linkCard: typeof linkCardConfig;
  };
export type CmsEditor = BlockNoteEditor<CmsBlockSchema>;
export type CmsBlock = PartialBlock<CmsBlockSchema>;
