import type { CmsBlock } from "#modules/content/blocknote.schema";

type SourceBlock = Readonly<{
  text: string;
  kind?: "heading" | "code" | "quote" | "list" | "link";
  image?: { url: string; alt: string; width?: number; height?: number };
}>;

export type MarkdownBlock = SourceBlock & { readonly id: string };

const inline = (content: CmsBlock["content"]): string => {
  if (typeof content === "string") return content;
  if (!content) return "";
  if (!Array.isArray(content)) {
    const rows = content.rows.map(({ cells }) =>
      cells.map((cell) =>
        inline(
          typeof cell === "object" && !Array.isArray(cell)
            ? cell.content
            : cell,
        )
          .replaceAll("|", "\\|")
          .replaceAll("\n", " "),
      ),
    );
    if (rows[0])
      rows.splice(
        1,
        0,
        rows[0].map(() => "---"),
      );
    return rows.map((row) => `| ${row.join(" | ")} |`).join("\n");
  }
  return content
    .map((part) => {
      if (typeof part === "string") return part;
      if (part.type === "link")
        return `[${inline(part.content)}](${part.href})`;
      const style = part.styles;
      let value = part.text;
      if (style.code) value = `\`${value}\``;
      if (style.bold) value = `**${value}**`;
      if (style.italic) value = `*${value}*`;
      if (style.strike) value = `~~${value}~~`;
      return value;
    })
    .join("");
};

const markdown = (block: CmsBlock, number: number): SourceBlock => {
  const text = inline(block.content);
  switch (block.type) {
    case "heading":
      return {
        kind: "heading",
        text: `${"#".repeat(block.props?.level ?? 1)} ${text}`,
      };
    case "quote":
      return { kind: "quote", text: `> ${text.replaceAll("\n", "\n> ")}` };
    case "codeBlock": {
      let length = 3;
      for (const [ticks] of text.matchAll(/`+/gu))
        length = Math.max(length, ticks.length + 1);
      const fence = "`".repeat(length);
      return {
        kind: "code",
        text: [fence + (block.props?.language ?? ""), text, fence].join("\n"),
      };
    }
    case "divider":
      return { text: "---" };
    case "bulletListItem":
    case "toggleListItem":
      return { kind: "list", text: `- ${text}` };
    case "numberedListItem":
      return { kind: "list", text: `${number}. ${text}` };
    case "checkListItem":
      return {
        kind: "list",
        text: (block.props?.checked ? "- [x] " : "- [ ] ") + text,
      };
    case "linkCard": {
      const props = block.props;
      return {
        kind: "link",
        text: `[${props?.title || props?.siteName || "Link"}](${
          props?.url ?? ""
        })${props?.description ? `\n${props.description}` : ""}`,
      };
    }
    case "image":
    case "audio":
    case "video":
    case "file": {
      const url = block.props?.url ?? "";
      const alt = block.props?.caption || block.props?.name || block.type;
      const link = `[${alt}](${url})`;
      if (block.type === "image" && /^https?:\/\//iu.test(url)) {
        const { intrinsicWidth: width, intrinsicHeight: height } =
          block.props ?? {};
        return { text: `!${link}`, image: { url, alt, width, height } };
      }
      return { kind: "link", text: link };
    }
    case "paragraph":
    case "table":
    case "column":
    case "columnList":
    case undefined:
      return { text };
  }
};

// Keep media attached to the source block. Text that looks like an image never initiates a request.
export const terminalMarkdown = (
  blocks: readonly CmsBlock[],
  indent = "",
  prefix = "",
): MarkdownBlock[] => {
  let number = 0;
  const result: MarkdownBlock[] = [];
  for (const [index, block] of blocks.entries()) {
    const id = `${prefix}${index}`;
    number =
      block.type === "numberedListItem"
        ? (block.props?.start ?? number + 1)
        : 0;
    const item = markdown(block, number);
    if (item.text)
      result.push({
        ...item,
        id,
        text: indent + item.text.replaceAll("\n", `\n${indent}`),
      });
    if (block.children?.length)
      result.push(
        ...terminalMarkdown(
          block.children,
          item.kind === "list" ? `${indent}  ` : indent,
          `${id}.`,
        ),
      );
  }
  return result;
};
