import assert from "node:assert/strict";
import test from "node:test";
import contact from "../api/contact.ts";

const note = {
  name: "Visitor",
  email: "visitor@example.com",
  message: "Hello!",
  stamp: "Manchester bee",
  website: "",
};
const key = crypto.randomUUID();
function post(fields = {}, headers = {}) {
  return contact.fetch(
    new Request("https://www.sheddy.xyz/api/contact", {
      method: "POST",
      headers: {
        origin: "https://www.sheddy.xyz",
        "content-type": "application/json",
        "idempotency-key": key,
        ...headers,
      },
      body: JSON.stringify({ ...note, ...fields }),
    }),
  );
}

test("rejects unsolicited or invalid input before sending", async (t) => {
  const send = t.mock.method(globalThis, "fetch", () =>
    assert.fail("unexpected mail"),
  );
  for (const fields of [
    { website: "spam" },
    { name: " " },
    { message: "x".repeat(601) },
    { email: "user@example.com\nBcc: other@example.com" },
    { stamp: "fake" },
  ])
    assert.equal((await post(fields)).status, 400);
  assert.equal(
    (await post({}, { origin: "https://other.example" })).status,
    403,
  );
  assert.equal((await post({}, { "idempotency-key": "" })).status, 400);
  assert.equal(send.mock.callCount(), 0);
});

test("only confirms a postcard when the provider returns a message ID", async (t) => {
  const original = process.env;
  t.after(() => {
    process.env = original;
  });
  process.env = {
    CONTACT_FROM: "post@example.org",
    CONTACT_TO: "inbox@example.org",
  };
  const send = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ id: "accepted" }),
  );
  assert.equal((await post()).status, 503);
  process.env.RESEND_API_KEY = "test";
  send.mock.mockImplementationOnce(async () =>
    Response.json({}, { status: 429 }),
  );
  send.mock.mockImplementationOnce(async () => {
    throw new Error("timeout");
  }, 1);
  send.mock.mockImplementationOnce(async () => Response.json({}), 2);
  for (let i = 0; i < 3; i++) assert.equal((await post()).status, 502);
  assert.deepEqual(await (await post({ to: "other@example.org" })).json(), {
    sent: true,
  });
  for (const {
    arguments: [, options],
  } of send.mock.calls) {
    assert.equal(typeof options?.body, "string");
    const mail = JSON.parse(String(options?.body));
    assert.deepEqual(mail.to, ["inbox@example.org"]);
    assert.equal(mail.reply_to, note.email);
    assert.ok(mail.text.includes(note.message));
    assert.equal(
      new Headers(options?.headers).get("Idempotency-Key"),
      "postcard/" + key,
    );
  }
});
