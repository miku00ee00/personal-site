import { ok, rejects } from "node:assert/strict";
import { createHash } from "node:crypto";

import {
  Connection,
  Pool,
  type QueryResult,
} from "drizzle-orm/postgres/client";
import * as Effect from "effect/Effect";
import { decodeJwt, SignJWT } from "jose";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
  vi,
} from "vitest";

import type { runApp as run } from "#modules/app.layer";

describe("dashboard authentication", () => {
  const token = "test-auth-token";
  const cookies = new Map<string, { value: string; options: unknown }>();
  const store = {
    get: (name: string) => cookies.get(name),
    set: (name: string, value: string, options: unknown) =>
      cookies.set(name, { value, options }),
    delete: (name: string) => cookies.delete(name),
  };
  const readCookies = vi.fn(async () => store);
  const requestHeaders = new Headers();
  const updateTag = vi.fn();
  const revalidateTag = vi.fn();
  const cacheTag = vi.fn();

  afterEach(() => {
    cookies.clear();
    updateTag.mockClear();
    revalidateTag.mockClear();
    cacheTag.mockClear();
    vi.useRealTimers();
  });

  const sessionCookie = () => {
    const cookie = cookies.get("auth_session");
    ok(cookie);
    return cookie;
  };

  let runApp: typeof run;

  beforeAll(async () => {
    vi.doMock("server-only", () => ({}));
    vi.doMock("next/cache", () => ({ cacheTag, updateTag, revalidateTag }));
    vi.spyOn(Pool.prototype, "acquire").mockResolvedValue(
      new Connection<{ pooled: true }>({ url: "postgresql://localhost/test" }),
    );
    vi.spyOn(Pool.prototype, "release").mockImplementation(() => {});
    for (const [key, value] of Object.entries({
      AUTH_TOKEN: token,
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://localhost/test",
      S3_ENDPOINT: "http://storage:8333",
      S3_REGION: "us-east-1",
      S3_ACCESS_KEY_ID: "test",
      S3_SECRET_ACCESS_KEY: "test",
      S3_FORCE_PATH_STYLE: "true",
      S3_BUCKET: "bucket",
      S3_PUBLIC_URL: "https://example.org/bucket",
      NEXT_PUBLIC_APP_TIMEZONE: "UTC",
    }))
      vi.stubEnv(key, value);
    vi.doMock("next/headers", () => ({
      headers: async () => requestHeaders,
      cookies: readCookies,
    }));
    ({ runApp } = await import("#modules/app.layer"));
  });

  afterAll(async () => {
    const { app } = await import("#modules/app.layer");
    await app.dispose();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  const signIn = async () => {
    const { authenticateToken } = await import("./auth.actions");
    expect(await authenticateToken(token)).toBe(true);
  };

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
      expect((await Effect.runPromise(passkeyOrigin)).origin).toBe(origin);
    }
    for (const [host, origin] of [
      ["localhost:3000", "http://localhost:3001"],
      ["blog.example.org", "https://other.example.org"],
      ["blog.example.org", "http://blog.example.org"],
    ]) {
      requestHeaders.set("host", host);
      requestHeaders.set("origin", origin);
      await expect(Effect.runPromise(passkeyOrigin)).rejects.toMatchObject({
        _tag: "InvalidPasskeyOrigin",
      });
    }
    requestHeaders.delete("origin");
    await expect(Effect.runPromise(passkeyOrigin)).rejects.toMatchObject({
      _tag: "InvalidPasskeyOrigin",
    });
  });

  test("login only issues a challenge for a passkey registered on this host", async () => {
    const { beginPasskeyLogin } = await import("./auth.actions");
    const key = {
      id: "YWJj",
      rp_id: "blog.example.org",
      user_handle: "ZGVm",
      public_key: "Z2hp",
      counter: 0,
    };
    const empty = { rows: [], columns: [], rowCount: 0, command: "DELETE" };
    const pool: {
      query(
        sql: string,
      ): PromiseLike<QueryResult<{ key: string; value: typeof key }>>;
    } = Pool.prototype;
    const result = (value: typeof key) => ({
      ...empty,
      rows: [{ key: "auth.passkey", value }],
      rowCount: 1,
      command: "SELECT",
    });
    const read = vi
      .spyOn(pool, "query")
      .mockResolvedValueOnce(empty)
      .mockResolvedValueOnce(result({ ...key, rp_id: "other.example.org" }))
      .mockResolvedValue(result(key));
    const batch = vi
      .spyOn(Pool.prototype, "batch")
      .mockResolvedValue([empty, { ...empty, command: "INSERT", rowCount: 1 }]);
    try {
      requestHeaders.set("host", key.rp_id);
      requestHeaders.set("origin", `https://${key.rp_id}`);
      expect(await beginPasskeyLogin()).toBeNull();
      expect(await beginPasskeyLogin()).toBeNull();
      expect(batch).not.toHaveBeenCalled();
      expect(cookies.size).toBe(0);
      const options = await beginPasskeyLogin();
      ok(options);
      expect(options.rpId).toBe(key.rp_id);
      expect(options.userVerification).toBe("required");
      expect(batch).toHaveBeenCalledOnce();
      expect(cookies.has(`passkey_${options.challenge}`)).toBe(true);
    } finally {
      read.mockRestore();
      batch.mockRestore();
    }
  });

  test("each passkey prompt gets its own short-lived cookie after the batch succeeds", async () => {
    const { saveChallenge } =
      await import("#/services/auth/passkey-challenge.service");
    const origin = new URL("https://blog.example.org");
    const empty = { rows: [], columns: [], rowCount: 0, command: "DELETE" };
    const batch = vi
      .spyOn(Pool.prototype, "batch")
      .mockResolvedValue([empty, { ...empty, command: "INSERT", rowCount: 1 }]);
    try {
      await saveChallenge(origin, "YWJj").pipe(runApp);
      await saveChallenge(origin, "ZGVm").pipe(runApp);
      expect(batch).toHaveBeenCalledTimes(2);
      expect(batch.mock.calls[0][0]).toHaveLength(2);
      const first = cookies.get("passkey_YWJj");
      const second = cookies.get("passkey_ZGVm");
      expect(first?.options).toEqual({
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        path: "/",
        maxAge: 120,
      });
      expect(second).toBeDefined();
      expect(first?.value).not.toBe(second?.value);
      batch.mockRejectedValueOnce(new Error("Offline"));
      await expect(
        saveChallenge(origin, "Z2hp").pipe(runApp),
      ).rejects.toThrow();
      expect(cookies.has("passkey_Z2hp")).toBe(false);
    } finally {
      batch.mockRestore();
    }
  });

  test("consuming a challenge checks its origin, value and expiry and cannot be repeated", async () => {
    const { consumeChallenge } =
      await import("#/services/auth/passkey-challenge.service");
    const origin = "http://localhost:3000";
    requestHeaders.set("host", "localhost:3000");
    requestHeaders.set("origin", origin);
    const now = Date.now();
    vi.setSystemTime(now);
    const record = {
      origin,
      challenge: "YWJj",
      user_handle: null,
      expires_at: now + 120_000,
    };
    const cookie = {
      value: "125d2f53-07a5-451e-a2c0-e85920f0a30b",
      options: {},
    };
    const empty = { rows: [], columns: [], rowCount: 0, command: "DELETE" };
    const pool: {
      query(sql: string): PromiseLike<QueryResult<{ value: typeof record }>>;
    } = Pool.prototype;
    const query = vi.spyOn(pool, "query").mockResolvedValue(empty);
    try {
      for (const value of [
        { ...record, origin: "https://other.example.org" },
        { ...record, challenge: "ZGVm" },
        { ...record, expires_at: now },
        record,
      ]) {
        cookies.set("passkey_YWJj", cookie);
        query.mockResolvedValueOnce({
          ...empty,
          rows: [{ value }],
          rowCount: 1,
        });
        const result = await consumeChallenge("YWJj").pipe(runApp);
        expect(cookies.has("passkey_YWJj")).toBe(false);
        if (value === record)
          expect(result?.verification).toEqual({
            expectedChallenge: "YWJj",
            expectedOrigin: origin,
            expectedRPID: "localhost",
            requireUserVerification: true,
          });
        else expect(result).toBeUndefined();
      }
      cookies.set("passkey_YWJj", cookie);
      expect(await consumeChallenge("YWJj").pipe(runApp)).toBeUndefined();
      expect(query).toHaveBeenCalledTimes(5);
    } finally {
      query.mockRestore();
    }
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
    const { isAuthed } = await import("#/services/auth/session.service");
    const verify = vi
      .spyOn(passkey, "verifyPasskey")
      .mockReturnValue(Effect.succeed(true));
    try {
      expect(await authenticatePasskey("YWJj", passkeyResponse)).toBe(true);
      expect(await isAuthed.pipe(runApp)).toBe(true);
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
    const { isAuthed } = await import("#/services/auth/session.service");
    expect(await authenticateToken(token)).toBe(true);
    expect(sessionCookie().options).toEqual({
      httpOnly: true,
      secure: false,
      sameSite: "strict",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    expect(JSON.stringify(decodeJwt(sessionCookie().value))).not.toContain(
      token,
    );
    expect(await isAuthed.pipe(runApp)).toBe(true);
    await logout();
    expect(cookies.has("auth_session")).toBe(false);
    expect(await isAuthed.pipe(runApp)).toBe(false);
  });

  test("a different request cannot reuse the first request's cookie store", async () => {
    const { isAuthed } = await import("#/services/auth/session.service");
    await signIn();
    expect(await isAuthed.pipe(runApp)).toBe(true);
    readCookies.mockResolvedValueOnce({ ...store, get: () => undefined });
    expect(await isAuthed.pipe(runApp)).toBe(false);
    expect(await isAuthed.pipe(runApp)).toBe(true);
  });

  test("the proxy protects dashboard routes on every host and redirects the root once", async () => {
    const { NextRequest } = await import("next/server");
    const { unstable_doesMiddlewareMatch } =
      await import("next/experimental/testing/server");
    const { config, proxy } = await import("#/proxy");
    const origin = "https://example.org";
    const matches = (path: string) =>
      unstable_doesMiddlewareMatch({
        config,
        url: `${origin}${path}`,
        headers: { host: "example.org" },
      });
    const request = (path: string, method = "GET") =>
      proxy(new NextRequest(`${origin}${path}`, { method }));

    for (const path of [
      "/dashboard",
      "/dashboard/posts",
      "/dashboard/thoughts/new",
      "/dashboard/posts/123/edit",
      "/dashboard/files?folder=audio",
    ]) {
      expect(matches(path)).toBe(true);
      const response = await request(path);
      expect(response?.status).toBe(307);
      expect(response?.headers.get("location")).toBe(`${origin}/auth`);
    }
    expect((await request("/dashboard/posts", "POST"))?.status).toBe(303);
    for (const path of ["/auth", "/dashboard-preview", "/posts"]) {
      expect(matches(path)).toBe(false);
    }
    await signIn();
    expect((await request("/dashboard"))?.headers.get("location")).toBe(
      `${origin}/dashboard/posts`,
    );
    expect(await request("/dashboard/posts")).toBeUndefined();
    sessionCookie().value = "invalid";
    expect(
      (await request("/dashboard/thoughts"))?.headers.get("location"),
    ).toBe(`${origin}/auth`);
  });

  test("logout clears the session before redirecting", async () => {
    const { logoutAndRedirect } = await import("./auth.actions");
    await signIn();
    await expect(logoutAndRedirect()).rejects.toThrow("NEXT_REDIRECT");
    expect(cookies.has("auth_session")).toBe(false);
  });

  test("sessions expire exactly seven days after sign-in", async () => {
    const { isAuthed } = await import("#/services/auth/session.service");
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    await signIn();
    vi.setSystemTime(new Date("2026-01-07T23:59:59Z"));
    expect(await isAuthed.pipe(runApp)).toBe(true);
    vi.setSystemTime(new Date("2026-01-08T00:00:00Z"));
    expect(await isAuthed.pipe(runApp)).toBe(false);
  });

  test("a modified session signature is rejected", async () => {
    const { isAuthed } = await import("#/services/auth/session.service");
    await signIn();
    const cookie = sessionCookie();
    const [header, payload, signature] = cookie.value.split(".");
    const changed = signature.startsWith("A") ? "B" : "A";
    cookie.value = `${header}.${payload}.${changed}${signature.slice(1)}`;
    expect(await isAuthed.pipe(runApp)).toBe(false);
  });

  test("rotating the access token invalidates existing sessions", async () => {
    const { isAuthed } = await import("#/services/auth/session.service");
    await signIn();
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
    expect(await isAuthed.pipe(runApp)).toBe(true);
    cookie.value = await sign("previous-token");
    expect(await isAuthed.pipe(runApp)).toBe(false);
  });

  test("requireAuth checks the current session on every run", async () => {
    const { AuthError, requireAuth } =
      await import("#/services/auth/session.service");
    const { logout } = await import("./auth.actions");

    await rejects(requireAuth.pipe(runApp), AuthError);
    await signIn();
    await expect(requireAuth.pipe(runApp)).resolves.toBeUndefined();
    await logout();
    await rejects(requireAuth.pipe(runApp), AuthError);
  });

  test("actions require a session before validating input", async () => {
    const { managePasskey, finishRegistration, revokePasskey } =
      await import("#dashboard/actions/passkey.actions");
    const { saveConfigs } =
      await import("#app/(site)/dashboard/home/_actions/config.actions");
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
      () => saveConfigs({ site: {} }),
      () => loadLinkMetadata(""),
      () => post.savePost({ ...target, content: [] }),
      () => post.deletePost(target.id),
      () => post.setPostStatus(target),
      () => thought.saveThought({ ...target, content: [] }),
      () => thought.deleteThought(target.id),
      () => thought.setThoughtStatus(target),
      () => signObjectUpload({ path: "", size: 0, type: "" }),
      () => createFolder("photos/"),
      () => deleteObject("../private"),
    ]) {
      await rejects(action, AuthError);
    }
  });

  test("uses the same signed PUT for files and recordings", async () => {
    const { signObjectUpload } = await import("#dashboard/actions/s3.actions");
    await signIn();
    for (const input of [
      { path: "files/notes.txt", type: "text/plain", size: 5 },
      {
        path: "audio/id.wav",
        type: "audio/wav",
        size: 42,
        metadata: { recording: "e30" },
      },
    ]) {
      const { signedUrl, headers, url } = await signObjectUpload(input);
      expect(url).toBe(`https://example.org/bucket/${input.path}`);
      const signed = new URL(signedUrl).searchParams
        .get("X-Amz-SignedHeaders")
        ?.split(";");
      expect(signed).toEqual(expect.arrayContaining(Object.keys(headers)));
      expect(headers["content-type"]).toBe(input.type);
      expect(headers["if-none-match"]).toBe("*");
    }
  });

  test("saveConfigs writes and invalidates only submitted keys in one statement", async () => {
    const { saveConfigs } =
      await import("#app/(site)/dashboard/home/_actions/config.actions");
    const { LIKES, VISITS } = await import("#modules/config");
    await signIn();
    const pool: {
      query(sql: string, params: unknown[]): PromiseLike<QueryResult>;
    } = Pool.prototype;
    const query = vi.spyOn(pool, "query").mockResolvedValue({
      rows: [],
      columns: [],
      rowCount: 2,
      command: "INSERT",
    });
    try {
      await expect(saveConfigs({})).rejects.toThrow(
        "Submit at least one configuration.",
      );
      await expect(saveConfigs({ [LIKES]: undefined })).rejects.toThrow(
        "Missing configuration value",
      );
      expect(query).not.toHaveBeenCalled();
      await saveConfigs({ [LIKES]: 1, [VISITS]: 2 });
      expect(query).toHaveBeenCalledOnce();
      expect(
        query.mock.calls[0][1].filter((_, index) => index % 2 === 0),
      ).toEqual([LIKES, VISITS]);
      expect(updateTag.mock.calls).toEqual([
        ["config:desk.likes"],
        ["config:desk.visits"],
      ]);
      query.mockRejectedValueOnce(new Error("Offline"));
      await expect(
        saveConfigs({ site: { title: "Offline" } }),
      ).rejects.toThrow();
      expect(updateTag).toHaveBeenCalledTimes(2);
    } finally {
      query.mockRestore();
    }
  });

  test("content actions preserve post titles and invalidate the owning collection", async () => {
    const { savePost, setPostStatus } =
      await import("#app/(site)/dashboard/posts/_actions/post.actions");
    const { saveThought } =
      await import("#app/(site)/dashboard/thoughts/_actions/thought.actions");
    await signIn();
    const id = "125d2f53-07a5-451e-a2c0-e85920f0a30b";
    const draft = {
      status: "hide" as const,
      published_at: "2026-01-01T00:00:00Z",
      content: [],
    };
    const pool: {
      query(
        sql: string,
        params: unknown[],
      ): PromiseLike<QueryResult<{ id: string }>>;
    } = Pool.prototype;
    const query = vi.spyOn(pool, "query").mockResolvedValue({
      rows: [{ id }],
      columns: [],
      rowCount: 1,
      command: "INSERT",
    });
    try {
      expect(await savePost(draft)).toHaveProperty("error");
      expect(query).not.toHaveBeenCalled();
      expect(
        await savePost({
          ...draft,
          content: [{ type: "heading", content: "Test post" }],
        }),
      ).toEqual({ id });
      expect(query.mock.calls[0][1]).toContain("Test post");
      expect(await saveThought(draft)).toEqual({ id });
      expect(updateTag.mock.calls).toEqual([
        ["content:posts"],
        [`content:post:${id}`],
        ["content:thoughts"],
      ]);
      query.mockResolvedValueOnce({
        rows: [],
        columns: [],
        rowCount: 0,
        command: "UPDATE",
      });
      expect(await setPostStatus({ id, status: "show" })).toBe(false);
    } finally {
      query.mockRestore();
    }
  });

  test("only the cached caller tags configuration reads", async () => {
    const { queryConfigs } = await import("#/services/config.service");
    const { syncCounters } = await import("#terminal/actions/counters.actions");
    const { LIKES, VISITS } = await import("#modules/config");
    const pool: {
      query(
        sql: string,
        params: unknown[],
      ): PromiseLike<QueryResult<{ key: string; value: number }>>;
    } = Pool.prototype;
    const query = vi.spyOn(pool, "query").mockResolvedValue({
      rows: [
        { key: LIKES, value: 2 },
        { key: VISITS, value: 3 },
      ],
      columns: [],
      rowCount: 2,
      command: "SELECT",
    });
    try {
      const counts = queryConfigs(LIKES, VISITS);
      expect(query).not.toHaveBeenCalled();
      expect(await counts.pipe(runApp)).toEqual({ [LIKES]: 2, [VISITS]: 3 });
      expect(cacheTag).not.toHaveBeenCalled();
      expect(await syncCounters()).toEqual({ likes: 2, visits: 3 });
      expect(cacheTag.mock.calls).toEqual([
        ["config:desk.likes", "config:desk.visits"],
      ]);
    } finally {
      query.mockRestore();
    }
  });

  test("counter writes are lazy and only invalidate the updated key on success", async () => {
    const { incrementConfig } = await import("#/services/config.service");
    const { LIKES, VISITS } = await import("#modules/config");
    const pool: {
      query(
        sql: string,
        params: unknown[],
      ): PromiseLike<QueryResult<{ value: number }>>;
    } = Pool.prototype;
    const query = vi.spyOn(pool, "query").mockResolvedValue({
      rows: [{ value: 7 }],
      columns: [],
      rowCount: 1,
      command: "INSERT",
    });
    try {
      const increment = incrementConfig(LIKES, 2);
      await expect(incrementConfig(VISITS, 0).pipe(runApp)).rejects.toThrow();
      expect(query).not.toHaveBeenCalled();
      query.mockRejectedValueOnce(new Error("Write failed"));
      await expect(incrementConfig(VISITS, 1).pipe(runApp)).rejects.toThrow();
      expect(revalidateTag).not.toHaveBeenCalled();
      expect(await increment.pipe(runApp)).toBe(7);
      expect(query).toHaveBeenCalledTimes(2);
      expect(revalidateTag.mock.calls).toEqual([
        ["config:desk.likes", { expire: 0 }],
      ]);
    } finally {
      query.mockRestore();
    }
  });

  test("configuration reads reject unregistered keys", async () => {
    const { queryConfig } = await import("#/services/config.service");
    // @ts-expect-error Unknown keys must also be rejected at compile time.
    const invalid = queryConfig("unknown.key");
    await rejects(invalid.pipe(runApp), /Invalid configuration keys/);
  });
});
