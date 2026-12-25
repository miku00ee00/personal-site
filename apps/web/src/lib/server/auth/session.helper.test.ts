import { beforeAll, describe, expect, mock, test } from "bun:test";
import { rejects } from "node:assert/strict";

import {
  createSessionToken,
  isValidSession,
  SESSION_SECONDS,
} from "./session.helper";
const now = new Date("2026-09-13T00:00:00Z");
describe("single-token admin sessions", () => {
  test("validates a signed session and never embeds the access token", async () => {
    const token = "test-private-value";
    const session = await createSessionToken(token, now);
    expect(await isValidSession(session, token, now)).toBe(true);
    expect(
      Buffer.from(session.split(".")[1], "base64url").toString(),
    ).not.toContain(token);
  });
  test("rejects missing, tampered, expired and rotated sessions", async () => {
    const session = await createSessionToken("x", now);
    expect(await isValidSession(`${session.slice(0, -4)}AAAA`, "x", now)).toBe(
      false,
    );
    expect(await isValidSession(session, "y", now)).toBe(false);
    expect(await isValidSession(undefined, "x", now)).toBe(false);
    expect(
      await isValidSession(
        session,
        "x",
        new Date(now.getTime() + SESSION_SECONDS * 1000),
      ),
    ).toBe(false);
  });
});

describe("dashboard authentication", () => {
  const token = "test-admin-token";
  let session: string | undefined;
  const requestHeaders = new Headers();

  beforeAll(async () => {
    await mock.module("server-only", () => ({}));
    await mock.module("../env.schema", () => ({ ENV: { ADMIN_TOKEN: token } }));
    await mock.module("next/headers", () => ({
      headers: async () => requestHeaders,
      cookies: async () => ({
        get: () => (session ? { value: session } : undefined),
      }),
    }));
  });

  test("passkeys accept the current HTTPS host or localhost on any port", async () => {
    const { passkeyOrigin } = await import("./passkey-challenge.service");
    for (const origin of [
      "https://blog.example.org",
      "http://localhost:3001",
      "http://localhost:4200",
    ]) {
      requestHeaders.set("host", new URL(origin).host);
      requestHeaders.set("origin", origin);
      expect((await passkeyOrigin()).origin).toBe(origin);
    }
    for (const [host, origin] of [
      ["localhost:3000", "http://localhost:3001"],
      ["blog.example.org", "https://other.example.org"],
      ["blog.example.org", "http://blog.example.org"],
    ]) {
      requestHeaders.set("host", host);
      requestHeaders.set("origin", origin);
      await rejects(passkeyOrigin);
    }
    requestHeaders.delete("origin");
    await rejects(passkeyOrigin);
  });

  test("passkey login requires the matching browser challenge", async () => {
    const { finishPasskeyLogin } = await import("../actions/auth.actions");
    requestHeaders.set("host", "localhost:3000");
    requestHeaders.set("origin", "http://localhost:3000");
    const result = await finishPasskeyLogin("YWJj", {
      id: "YWJj",
      rawId: "YWJj",
      type: "public-key",
      clientExtensionResults: {},
      response: { clientDataJSON: "", authenticatorData: "", signature: "" },
    });
    expect(result).toBe(false);
  });

  test("login rejects empty, incorrect and whitespace-padded tokens", async () => {
    const { login } = await import("../actions/auth.actions");
    for (const input of ["", "wrong", ` ${token} `]) {
      expect(await login(input)).toEqual({ error: "Invalid token." });
    }
  });

  test("withAuth preserves arguments, return values and errors for an admin", async () => {
    const { withAuth } = await import("./session.service");
    const failure = new Error("Missing file");
    const file = { path: "files/photo.jpg" };
    const read = withAuth(async (folder: string, name: string) => {
      if (file.path !== `${folder}/${name}`) throw failure;
      return file;
    });

    session = await createSessionToken(token, new Date());
    try {
      expect(await read("files", "photo.jpg")).toBe(file);
      await rejects(
        () => read("files", "missing.jpg"),
        (error) => error === failure,
      );
    } finally {
      session = undefined;
    }
  });

  test("actions require a session before validating input", async () => {
    const { managePasskey, finishRegistration, revokePasskey } =
      await import("../actions/auth.actions");
    const { saveHomepage } =
      await import("../actions/desk-configuration.actions");
    const { deleteGuestbookEntry } =
      await import("../actions/guestbook.actions");
    const { importAudio } = await import("../actions/audio.actions");
    const { loadLinkMetadata } =
      await import("../actions/link-metadata.actions");
    const { loadContent, saveContent, deleteContent, setContentStatus } =
      await import("../actions/content.actions");
    const { createFolder, deleteObject, signObjectUpload } =
      await import("../actions/s3.actions");
    const { AdminAccessError } = await import("./session.service");
    const target = { kind: "posts", id: "invalid" } as const;
    for (const action of [
      () => managePasskey(),
      () =>
        finishRegistration("", {
          id: "",
          rawId: "",
          response: { clientDataJSON: "", attestationObject: "" },
          clientExtensionResults: {},
          type: "public-key",
        }),
      () => revokePasskey("invalid"),
      () => importAudio("invalid"),
      () => saveHomepage({ items: [] }),
      () => deleteGuestbookEntry(""),
      () => loadLinkMetadata(""),
      () => loadContent(target),
      () =>
        saveContent({
          ...target,
          content: [],
          status: "hide",
          published_at: "",
        }),
      () => deleteContent(target),
      () => setContentStatus({ ...target, status: "show" }),
      () => signObjectUpload({ name: "", size: 0, type: "" }),
      () => createFolder("photos/"),
      () => deleteObject("../private"),
    ]) {
      await rejects(action, AdminAccessError);
    }
  });

  test("direct dashboard reads require an admin session", async () => {
    const { readAdminDeskConfiguration } =
      await import("../desk/desk-configuration.service");
    const { listManagedGuestbook } = await import("../desk/guestbook.service");
    const { listManagedPosts, listManagedThoughts, readContent } =
      await import("../content/content.service");
    const { listAudioAssets } = await import("../audio/audio-assets.service");
    const { AdminAccessError } = await import("./session.service");
    for (const read of [
      () => readAdminDeskConfiguration(),
      () => listManagedGuestbook(0),
      () => listManagedPosts(),
      () => listManagedThoughts(),
      () => readContent("posts", "a2463c5a-e290-42c0-9856-66eb31b8aafe"),
      () => listAudioAssets(),
    ]) {
      await rejects(read, AdminAccessError);
    }
  });
});
