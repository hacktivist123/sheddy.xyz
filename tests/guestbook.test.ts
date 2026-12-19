import { test } from "node:test";
import assert from "node:assert/strict";
import { localGuestbook } from "../dev/local-guestbook.ts";
import { notesApi } from "../api/notes.ts";

const origin = "https://www.sheddy.xyz";
const request = (data?: unknown, source = origin) =>
  new Request(
    origin + "/api/notes",
    data
      ? {
          method: "POST",
          headers: { origin: source, "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
const note = { message: "For the next person", name: "", website: "" };

test("new visitors see prior notes, newest first, with no private fields", async (t) => {
  const { db, store } = localGuestbook();
  t.after(() => db.close());
  const api = notesApi(store, "test");
  const first = await api(request(note), "one");
  assert.equal(first.status, 201);
  const { note: posted } = await first.json();
  assert.equal(posted.name, "");
  assert.equal(
    (await api(request({ ...note, name: "Ada", message: "<b>Hi</b>" }), "two"))
      .status,
    201,
  );
  const read = async () => (await api(request(), "three")).json();
  const { notes } = await read();
  assert.deepEqual(
    notes.map((n: { name: string }) => n.name),
    ["Ada", ""],
  );
  assert.deepEqual(Object.keys(notes[0]).sort(), [
    "created",
    "id",
    "message",
    "name",
  ]);
  await db.query("UPDATE guest_notes SET hidden=true WHERE id=$1", [
    notes[0].id,
  ]);
  assert.deepEqual((await read()).notes, [posted]);
});
test("rejects invalid, cross-site and spam submissions and limits concurrent writes", async (t) => {
  const { db, store } = localGuestbook();
  t.after(() => db.close());
  const api = notesApi(store, "test");
  const send = (data: unknown) => api(request(data), "one");
  assert.equal(
    (await api(request(note, "https://other.example"), "one")).status,
    403,
  );
  for (const invalid of [
    { message: " " },
    { message: "x".repeat(181) },
    { website: "spam" },
    { name: "a".repeat(29) },
    { message: "https://example.com" },
  ]) {
    assert.equal((await send({ ...note, ...invalid })).status, 400);
  }
  const results = await Promise.all([send(note), send(note)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 429]);
});

test("earlier messages stay in order even if someone posts between pages", async (t) => {
  const { db, store } = localGuestbook();
  t.after(() => db.close());
  const api = notesApi(store, "test");
  for (let i = 0; i < 22; i++)
    assert.equal((await api(request(note), String(i))).status, 201);
  const first = await (await api(request(), "reader")).json();
  assert.equal(first.notes.length, 20);
  assert.equal(first.more, true);
  await api(request(note), "new");
  const next = await (
    await api(
      new Request(origin + "/api/notes?before=" + first.notes.at(-1).id),
      "reader",
    )
  ).json();
  assert.deepEqual(
    next.notes.map((n: { id: number }) => n.id),
    [2, 1],
  );
  assert.equal(next.more, false);
});

test("only the server role can call functions or access guestbook tables", async (t) => {
  const { db, ready, store } = localGuestbook();
  t.after(() => db.close());
  await ready;
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role);
    await assert.rejects(store.read(100, 20), /permission denied/);
    await assert.rejects(store.leave("abc", "", "hi"), /permission denied/);
    await assert.rejects(
      db.query("select * from guest_limits"),
      /permission denied/,
    );
    await assert.rejects(
      db.query("select * from guest_notes"),
      /permission denied/,
    );
    await db.exec("reset role");
  }
  await db.exec("set role service_role");
  const posted = await store.leave("abc", "", "hi");
  assert.equal(posted.length, 1);
  assert.deepEqual(await store.read(100, 20), posted);
});

test("Vercel forwards requests to Supabase and hides upstream errors", async (t) => {
  const oldEnv = process.env;
  process.env = {
    ...oldEnv,
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SECRET_KEY: "test-key",
  };
  t.after(() => {
    process.env = oldEnv;
  });
  const endpoint = (await import("../api/notes.ts")).default;
  const calls: Request[] = [];
  t.mock.method(globalThis, "fetch", async (url: URL, init: RequestInit) => {
    calls.push(new Request(url, init));
    return calls.length === 1
      ? Response.json([])
      : new Response("private error", { status: 403 });
  });
  assert.deepEqual(await (await endpoint.fetch(request())).json(), {
    notes: [],
    more: false,
  });
  assert.equal(
    calls[0].url,
    "https://example.supabase.co/rest/v1/rpc/read_guest_notes",
  );
  assert.equal(calls[0].headers.get("apikey"), "test-key");
  assert.deepEqual(await calls[0].json(), {
    before_id: Number.MAX_SAFE_INTEGER,
    page_size: 21,
  });
  const response = await endpoint.fetch(request(note));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {});
  assert.equal(
    calls[1].url,
    "https://example.supabase.co/rest/v1/rpc/leave_guest_note",
  );
  const args = await calls[1].json();
  assert.equal(args.body, note.message);
  assert.equal(args.author_name, "");
  assert.match(args.visitor_hash, /^[a-f0-9]{64}$/);
});
