import assert from "node:assert/strict";
import test from "node:test";
import { dev } from "astro";

test("Astro serves a postcard over HTTP and only mocks the outgoing email", async (t) => {
  process.env.RESEND_API_KEY = "test-key";
  process.env.CONTACT_FROM = "sender@example.org";
  process.env.CONTACT_TO = "inbox@example.org";
  const http = globalThis.fetch;
  let attempts = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: Parameters<typeof fetch>[0], options?: RequestInit) => {
      if (String(url) !== "https://api.resend.com/emails")
        return http(url, options);
      assert.equal(
        new Headers(options?.headers).get("authorization"),
        "Bearer test-key",
      );
      attempts++;
      return Response.json({ id: "accepted" });
    },
  );
  const server = await dev({
    server: { host: "127.0.0.1", port: 0 },
    logLevel: "silent",
  });
  t.after(() => server.stop());
  const origin = "http://127.0.0.1:" + server.address.port;
  const send = (source: string) =>
    http(origin + "/api/contact", {
      method: "POST",
      headers: {
        origin: source,
        "content-type": "application/json",
        "idempotency-key": crypto.randomUUID(),
      },
      body: JSON.stringify({
        name: "Test",
        email: "visitor@example.org",
        message: "Hello",
        website: "",
        stamp: "Manchester bee",
      }),
    });
  assert.equal((await send("https://other.example")).status, 403);
  const response = await send(origin);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { sent: true });
  assert.equal(attempts, 1);
});
