"use server";
import {
  generateAuthenticationOptions,
  type AuthenticationResponseJSON,
} from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { z } from "zod";

import {
  guestbookSubmissionSchema,
  type GuestbookDraft,
} from "#lib/shared/desk/desk.schema";

import {
  passkeyOrigin,
  saveChallenge,
} from "../auth/passkey-challenge.service";
import { readPasskey, verifyPasskey } from "../auth/passkey.service";
import { SESSION_COOKIE, startAdminSession } from "../auth/session.service";
import {
  listPublicThoughts,
  readPublicPost,
} from "../content/public-content.service";
import { terminalMarkdown } from "../content/terminal-markdown.helper";
import {
  addGuestbookEntry,
  readPublicGuestbook,
  readPublicNote,
} from "../desk/guestbook.service";
import { ENV } from "../env.schema";
import { increment } from "../statistics/statistics.service";

const pageIndex = z.int().min(0).max(100000);
const submission = z.strictObject(guestbookSubmissionSchema.shape);

export const like = async (amount: number) =>
  increment("desk.likes", z.int().positive().parse(amount));

export const readTerminalDocument = async (
  kind: "post" | "thought",
  id: string,
) => {
  const key = z.uuid().parse(id);
  z.enum(["post", "thought"]).parse(kind);
  if (kind === "post") {
    const post = await readPublicPost(key);
    return post ? terminalMarkdown(post.content) : null;
  }
  const thought = (await listPublicThoughts()).find((item) => item.id === key);
  return thought ? terminalMarkdown(thought.document) : null;
};

export const readGuestbook = async (page: number) =>
  readPublicGuestbook(pageIndex.parse(page));

export const readGuestbookFile = async (id: string) =>
  readPublicNote(
    z
      .string()
      .regex(/^[\w-]{1,128}$/u)
      .parse(id),
  );

export const submitGuestbook = async (draft: GuestbookDraft) =>
  addGuestbookEntry(submission.parse(draft));

export const authenticateToken = async (token: string) => {
  if (token !== ENV.ADMIN_TOKEN) return false;
  await startAdminSession();
  return true;
};

export const beginPasskeyLogin = async () => {
  const origin = await passkeyOrigin();
  const key = await readPasskey();
  if (key?.rp_id !== origin.hostname) return null;
  const options = await generateAuthenticationOptions({
    rpID: key.rp_id,
    userVerification: "required",
  });
  await saveChallenge(origin, options.challenge);
  return options;
};

export const authenticatePasskey = async (
  challenge: string,
  response: AuthenticationResponseJSON,
) => {
  if (!(await verifyPasskey(challenge, response))) return false;
  await startAdminSession();
  return true;
};

export const logout = async () => {
  (await cookies()).delete(SESSION_COOKIE);
};
