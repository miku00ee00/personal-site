import { expect, test } from "bun:test";

import { guestbookSubmissionSchema } from "#lib/shared/desk/desk.schema";
import { visitSchema } from "#lib/shared/desk/visit.schema";

import { visitorResponse, visitorWrite } from "./visitor-request.helper";

const origin = "https://example.org";
function post(body: string, site = origin, type = "application/json") {
  return new Request(`${origin}/api/desk/visit`, {
    method: "POST",
    headers: { origin: site, "Content-Type": type },
    body,
  });
}

test("visitor writes reject invalid origins, payloads and private paths before invoking services", async () => {
  let calls = 0;
  const write = (request: Request) =>
    visitorWrite(request, visitSchema, async () => ++calls);
  const body = JSON.stringify({ path: "/" });
  expect((await write(post(body, "https://other.example"))).status).toBe(403);
  expect((await write(post(body, origin, "text/plain"))).status).toBe(415);
  expect((await write(post(" ".repeat(8193)))).status).toBe(413);
  for (const invalid of [
    "{",
    "null",
    '{"path":"/dashboard"}',
    '{"path":"/posts/bad"}',
    '{"path":"/","operation":"delete"}',
  ])
    expect((await write(post(invalid))).status).toBe(400);
  expect(calls).toBe(0);
  for (const path of [
    "/",
    "/posts",
    "/thoughts",
    "/posts/11111111-1111-4111-8111-111111111111",
  ]) {
    const response = await write(post(JSON.stringify({ path })));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  }
  expect(calls).toBe(4);
});

test("normalize visitor messages and never expose service errors", async () => {
  const data = { name: " QA ", email: "", message: "  Hello  " };
  const result = await visitorWrite(
    post(JSON.stringify(data)),
    guestbookSubmissionSchema,
    async (entry) => entry,
  );
  expect(await result.json()).toEqual({
    name: "QA",
    email: "",
    message: "Hello",
  });
  const response = await visitorResponse(async () => {
    throw new Error("Private service details");
  });
  expect(response.status).toBe(502);
  expect(await response.text()).toBe("");
});

test("accept only the browser-facing loopback host and port when Next normalizes the request URL", async () => {
  const write = (origin: string) =>
    visitorWrite(
      new Request("http://localhost:3000/api/desk/visit", {
        method: "POST",
        headers: {
          origin,
          host: "127.0.0.1:3000",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ path: "/" }),
      }),
      visitSchema,
      async () => null,
    );
  expect((await write("http://127.0.0.1:3000")).status).toBe(200);
  expect((await write("http://localhost:3000")).status).toBe(403);
  expect((await write("http://127.0.0.1:3001")).status).toBe(403);
  expect((await write("https://127.0.0.1:3000")).status).toBe(403);
});
