import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { projects } from "../src/data/work.ts";
import { activityApi } from "../api/activity.ts";
import { localActivity } from "../dev/local-activity.ts";

test("private report, reading depth, project clicks and reversible marks", async (t) => {
  const { db, ready, handle } = localActivity();
  t.after(() => db.close());
  await ready;
  const origin = "https://example.org";
  const url = origin + "/api/activity";
  const page = "/blog/first";
  const id = randomUUID();
  const secret = randomUUID();
  const get = (password: string) => handle(new Request(url, { headers: { authorization: "Bearer " + password } }));
  const report = async () => (await get(secret)).json();
  async function send(kind: string, value = "", path = page, expected = 204, from = origin) {
    const res = await handle(new Request(url, {
      method: "POST", headers: { origin: from, "content-type": "application/json" },
      body: JSON.stringify({ kind, page: path, id, value }),
    }));
    assert.equal(res.status, expected);
    assert.equal(await res.text(), "");
  }
  delete process.env.ANALYTICS_PASSWORD;
  assert.equal((await get("undefined")).status, 401);
  process.env.ANALYTICS_PASSWORD = secret;
  assert.equal((await get("bad")).status, 401);
  assert.match((await get(secret)).headers.get("cache-control")!, /no-store/);
  assert.equal((await report()).days.length, 30);
  await send("view", "https://example.com/?token=secret", page, 400);
  await send("mark", "spam", page, 400);
  await send("mark", "love", page, 403, "https://other.example");
  await send("play");
  await send("view", "example.net");
  await send("play");
  await send("finish");
  await send("mark", "love");
  await send("mark", "learn");
  await send("mark", "learn");
  await send("view", "", "/work");
  await send("project", "Kontinuo", "/work");
  await send("project", "Kontinuo", "/work");
  const data = await report();
  assert.deepEqual(data.articles, [{ page, views: 1, played: 1, halfway: 1, finished: 1, learn: 1, love: 0, try: 0 }]);
  assert.deepEqual(data.projects, [{ project: "Kontinuo", clicks: 1 }]);
  assert.deepEqual(data.sources, [{ source: "example.net", views: 1 }]);
  assert.equal(data.days.at(-1).views, 2);
  await send("mark", "");
  assert.equal((await report()).articles[0].learn, 0);
  assert.deepEqual((await db.query("select public.activity_report('production')->'articles' as a")).rows, [{ a: [] }]);
  await db.exec("reset role; set role anon");
  await assert.rejects(db.query("select * from public.margin_marks"), /permission denied/);
  await assert.rejects(db.query("select public.activity_report('local')"), /permission denied/);
});

test("the activity API accepts every featured project", async () => {
  const handle = activityApi(async () => {}, "local");
  for (const [value] of projects) {
    const response = await handle(new Request("https://example.org/api/activity", {
      method: "POST", headers: { origin: "https://example.org", "content-type": "application/json" },
      body: JSON.stringify({ kind: "project", page: "/work", id: randomUUID(), value }),
    }));
    assert.equal(response.status, 204, value);
  }
});
