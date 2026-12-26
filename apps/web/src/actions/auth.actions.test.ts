import {
  afterEach,
  beforeAll,
  describe,
  expect,
  mock,
  setSystemTime,
  spyOn,
  test,
} from "bun:test";
import { ok, rejects } from "node:assert/strict";
import { createHash } from "node:crypto";

import { decodeJwt, SignJWT } from "jose";

describe("dashboard authentication", () => {
  const token = "test-auth-token";
  const cookies = new Map<string, { value: string }>();
  const requestHeaders = new Headers();

  afterEach(() => {
    cookies.clear();
    setSystemTime();
  });

  const sessionCookie = () => {
    const cookie = cookies.get("auth_session");
    ok(cookie);
    return cookie;
  };

  beforeAll(async () => {
    await mock.module("server-only", () => ({}));
    await mock.module("#env/env.service", () => ({
      ENV: { AUTH_TOKEN: token },
    }));
    await mock.module("next/headers", () => ({
      headers: async () => requestHeaders,
      cookies: async () => ({
        get: (name: string) => cookies.get(name),
        set: (name: string, value: string) => cookies.set(name, { value }),
        delete: (name: string) => cookies.delete(name),
      }),
    }));
  });

  test("passkeys accept the current HTTPS host or localhost on any port", async () => {
    const { passkeyOrigin } =
      await import("#/services/auth/passkey-challenge.service");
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

  const passkeyResponse = {
    id: "YWJj",
    rawId: "YWJj",
    type: "public-key",
    clientExtensionResults: {},
    response: { clientDataJSON: "", authenticatorData: "", signature: "" },
  } as const;

  test("passkey login requires the matching browser challenge", async () => {
    const { authenticatePasskey } = await import("./auth.actions");
    requestHeaders.set("host", "localhost:3000");
    requestHeaders.set("origin", "http://localhost:3000");
    const result = await authenticatePasskey("YWJj", passkeyResponse);
    expect(result).toBe(false);
    expect(cookies.has("auth_session")).toBe(false);
  });

  test("a verified passkey starts a session through the shared action", async () => {
    const passkey = await import("#/services/auth/passkey.service");
    const { authenticatePasskey } = await import("./auth.actions");
    const { isValidSession } = await import("#/services/auth/session.service");
    const verify = spyOn(passkey, "verifyPasskey").mockResolvedValue(true);
    try {
      expect(await authenticatePasskey("YWJj", passkeyResponse)).toBe(true);
      expect(await isValidSession()).toBe(true);
    } finally {
      verify.mockRestore();
    }
  });

  test("login rejects empty, incorrect and whitespace-padded tokens", async () => {
    const { authenticateToken } = await import("./auth.actions");
    for (const input of ["", "wrong", ` ${token} `]) {
      expect(await authenticateToken(input)).toBe(false);
    }
    expect(cookies.size).toBe(0);
  });

  test("the shared sign-in and logout actions update the session", async () => {
    const { authenticateToken, logout } = await import("./auth.actions");
    const { isValidSession } = await import("#/services/auth/session.service");
    expect(await authenticateToken(token)).toBe(true);
    expect(JSON.stringify(decodeJwt(sessionCookie().value))).not.toContain(
      token,
    );
    expect(await isValidSession()).toBe(true);
    await logout();
    expect(cookies.has("auth_session")).toBe(false);
    expect(await isValidSession()).toBe(false);
  });

  test("sessions expire exactly seven days after sign-in", async () => {
    const { startSession, isValidSession } =
      await import("#/services/auth/session.service");
    setSystemTime(new Date("2026-01-01T00:00:00Z"));
    await startSession();
    setSystemTime(new Date("2026-01-07T23:59:59Z"));
    expect(await isValidSession()).toBe(true);
    setSystemTime(new Date("2026-01-08T00:00:00Z"));
    expect(await isValidSession()).toBe(false);
  });

  test("a modified session signature is rejected", async () => {
    const { startSession, isValidSession } =
      await import("#/services/auth/session.service");
    await startSession();
    const cookie = sessionCookie();
    const [header, payload, signature] = cookie.value.split(".");
    const changed = signature.startsWith("A") ? "B" : "A";
    cookie.value = `${header}.${payload}.${changed}${signature.slice(1)}`;
    expect(await isValidSession()).toBe(false);
  });

  test("rotating the access token invalidates existing sessions", async () => {
    const { startSession, isValidSession } =
      await import("#/services/auth/session.service");
    await startSession();
    const cookie = sessionCookie();
    const claims = decodeJwt(cookie.value);
    const sign = (secret: string) =>
      new SignJWT(claims)
        .setProtectedHeader({ alg: "HS256" })
        .sign(
          createHash("sha256")
            .update(`personal-site:auth-session:${secret}`)
            .digest(),
        );
    cookie.value = await sign(token);
    expect(await isValidSession()).toBe(true);
    cookie.value = await sign("previous-token");
    expect(await isValidSession()).toBe(false);
  });

  test("withAuth preserves arguments, return values and errors when authenticated", async () => {
    const { startSession, withAuth } =
      await import("#/services/auth/session.service");
    const failure = new Error("Missing file");
    const file = { path: "files/photo.jpg" };
    const read = withAuth(async (folder: string, name: string) => {
      if (file.path !== `${folder}/${name}`) throw failure;
      return file;
    });

    await startSession();
    expect(await read("files", "photo.jpg")).toBe(file);
    await rejects(
      () => read("files", "missing.jpg"),
      (error) => error === failure,
    );
  });

  test("actions require a session before validating input", async () => {
    const { managePasskey, finishRegistration, revokePasskey } =
      await import("#dashboard/actions/passkey.actions");
    const { saveConfigs } =
      await import("#app/(site)/dashboard/home/_actions/config.actions");
    const { deleteGuestbookEntry } =
      await import("#app/(site)/dashboard/guestbook/_actions/guestbook.actions");
    const { importAudio } =
      await import("#app/(site)/dashboard/home/_actions/audio.actions");
    const { loadLinkMetadata } =
      await import("#dashboard/actions/link-metadata.actions");
    const post =
      await import("#app/(site)/dashboard/posts/_actions/post.actions");
    const thought =
      await import("#app/(site)/dashboard/thoughts/_actions/thought.actions");
    const { createFolder, deleteObject, signObjectUpload } =
      await import("#dashboard/actions/s3.actions");
    const { AuthError } = await import("#/services/auth/session.service");
    const target = { id: "invalid", status: "hide", published_at: "" } as const;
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
      () => saveConfigs({ site: {} }),
      () => deleteGuestbookEntry(""),
      () => loadLinkMetadata(""),
      () => post.queryPost(target.id),
      () => post.savePost({ ...target, content: [] }),
      () => post.deletePost(target.id),
      () => post.setPostStatus(target),
      () => thought.queryThought(target.id),
      () => thought.saveThought({ ...target, content: [] }),
      () => thought.deleteThought(target.id),
      () => thought.setThoughtStatus(target),
      () => signObjectUpload({ name: "", size: 0, type: "" }),
      () => createFolder("photos/"),
      () => deleteObject("../private"),
    ]) {
      await rejects(action, AuthError);
    }
  });

  test("configuration reads reject unregistered keys", async () => {
    const { queryConfig } = await import("#modules/config/config.service");
    // @ts-expect-error Unknown keys must also be rejected at compile time.
    await rejects(queryConfig("unknown.key"), /Invalid configuration keys/);
  });

  test("the guestbook page redirects visitors before reading entries", async () => {
    await mock.module("#app/(site)/dashboard/guestbook/page.client", () => ({
      default: () => null,
    }));
    const { default: GuestbookPage } =
      await import("#app/(site)/dashboard/guestbook/page");
    await rejects(
      GuestbookPage({ searchParams: Promise.resolve({}) }),
      /NEXT_REDIRECT/,
    );
  });

  test("listing audio assets requires a valid session", async () => {
    const { listAudioAssets } = await import("#/services/audio/assets.service");
    const { AuthError } = await import("#/services/auth/session.service");
    await rejects(() => listAudioAssets(), AuthError);
  });
});
