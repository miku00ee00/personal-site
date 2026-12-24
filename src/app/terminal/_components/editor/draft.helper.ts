import {
  guestbookDraftSchema,
  type GuestbookDraft,
} from "#lib/shared/desk/desk.schema";

export const draftText = (draft: GuestbookDraft) =>
  [
    "---",
    `name: ${draft.name}`,
    `email: ${draft.email}`,
    `github: ${draft.githubUsername ?? ""}`,
    "---",
    "",
    draft.message,
  ].join("\n");

export const parseDraft = (text: string) => {
  const lines = text.split("\n");
  const fields = new Map<string, string>();
  if (lines[0] === "---") {
    const end = lines.indexOf("---", 1);
    if (end < 0) return { error: "End the header with --- on its own line." };
    for (let i = 1; i < end; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const match = /^(name|email|github):\s*(.*)$/u.exec(line);
      if (!match)
        return { error: `Line ${i + 1}: expected name:, email: or github:` };
      if (fields.has(match[1]))
        return { error: `Line ${i + 1}: duplicate ${match[1]}` };
      fields.set(match[1], match[2]);
    }
    lines.splice(0, end + 1);
    if (lines.at(0) === "") lines.shift();
  }
  const result = guestbookDraftSchema.safeParse({
    name: fields.get("name") ?? "",
    email: fields.get("email") ?? "",
    githubUsername: fields.get("github") ?? "",
    message: lines.join("\n"),
  });
  if (!result.success) {
    const issue = result.error.issues[0];
    return { error: `${String(issue.path[0])}: ${issue.message}` };
  }
  return { draft: result.data };
};
