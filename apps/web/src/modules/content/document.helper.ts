import type { CmsBlock } from "./blocknote.schema";

const inlineText = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(inlineText).join("");
  if (!value || typeof value !== "object") return "";
  if ("text" in value && typeof value.text === "string") return value.text;
  if ("content" in value) return inlineText(value.content);
  if ("rows" in value && Array.isArray(value.rows))
    return value.rows.map(inlineText).join(" ");
  if ("cells" in value && Array.isArray(value.cells))
    return value.cells.map(inlineText).join(" ");
  return "";
};
export const documentText = (blocks: readonly CmsBlock[]): string =>
  blocks
    .map((block) => {
      if (block.type === "linkCard")
        return (
          [block.props?.title, block.props?.description, block.props?.siteName]
            .filter(Boolean)
            .join(" ") ||
          block.props?.url ||
          ""
        );
      const name = block.props && "name" in block.props ? block.props.name : "";
      return [
        inlineText(block.content),
        name,
        documentText(block.children ?? []),
      ]
        .filter(Boolean)
        .join(" ");
    })
    .join("\n");

export const documentTitle = (blocks: readonly CmsBlock[]): string => {
  const heading = blocks.find((block) => block.type === "heading");
  return heading ? inlineText(heading.content).trim() : "";
};

export const countCharacters = (text: string) =>
  Array.from(text.replace(/\s/gu, "")).length;

export const imageFrame = (width?: number, height?: number) => ({
  width: width ? `${width}px` : "100%",
  aspectRatio: width && height ? `${width} / ${height}` : "4 / 3",
});
