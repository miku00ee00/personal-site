import type { ReadableFile } from "./files.helper";

export const readFile = async (file: ReadableFile, signal: AbortSignal) => {
  switch (file.kind) {
    case "text":
      return file.body;
    case "document":
      return (await file.read()) ?? "File no longer available.";
    case "public": {
      const response = await fetch(file.href, { signal, redirect: "error" });
      if (!response.ok) throw new Error("File unavailable");
      return response.text();
    }
  }
};

export type FileContent = Awaited<ReturnType<typeof readFile>>;
export const fileText = (content: FileContent) =>
  typeof content === "string"
    ? content
    : content.map((block) => block.text).join("\n");
