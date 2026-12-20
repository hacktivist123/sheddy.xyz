import { createHash, timingSafeEqual } from "node:crypto";

type Event = { kind: string; page: string; value: string; id: string };
type Rpc = (scope: string, event?: Event) => Promise<unknown>;
const names = new Set([
  "Kontinuo", "Pullbase", "Pullbase Agent", "GoIgnore", "Kpeek",
  "DevOps Learning Plan", "Agent Session Resume", "Auth Kit", "Cilium Playground",
]);
const hash = (s: string) => createHash("sha256").update(s).digest();
const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };
const status = (code: number) => new Response(null, { status: code, headers });

function parse(input: unknown): Event | undefined {
  if (!input || typeof input !== "object") return;
  const { kind, page, id, value = "" } = input as Event;
  if (typeof page !== "string" || typeof value !== "string" || typeof id !== "string" || typeof kind !== "string") return;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)) return;
  const article = /^\/blog\/[a-z0-9-]{1,180}$/.test(page);
  if (kind === "view") {
    if (!article && !/^\/(?:work|about|uses|talks|blog|tags|bookmarks)?$/.test(page)) return;
    if (value && value !== "Direct" && !/^(?=.{1,200}$)(?:[a-z0-9-]+\.)+[a-z]{2,63}$/.test(value)) return;
  } else if (kind === "project") {
    if (!["/", "/work"].includes(page) || !names.has(value)) return;
  } else if (!article) return;
  else if (kind === "mark") {
    if (!["", "love", "learn", "try"].includes(value)) return;
  } else if (!["half", "finish", "play"].includes(kind) || value) return;
  return { kind, page, value, id: hash(page + id).toString("hex") };
}

export function activityApi(rpc: Rpc, scope: string) {
  const limits = new Map<string, number>();
  let windowEnd = 0;
  return async (request: Request) => {
    const h = request.headers;
    try {
      if (request.method === "GET") {
        const password = process.env.ANALYTICS_PASSWORD;
        if (!password || !timingSafeEqual(hash(h.get("authorization") ?? ""), hash("Bearer " + password))) return status(401);
        return Response.json(await rpc(scope), { headers });
      }
      if (request.method !== "POST") return status(405);
      if (h.get("origin") !== new URL(request.url).origin) return status(403);
      if (h.get("content-type")?.split(";")[0] !== "application/json") return status(415);
      if (Number(h.get("content-length")) > 1024) return status(413);
      const event = parse(await request.json().catch(() => null));
      if (!event) return status(400);
      // Per-instance burst protection. Discard the buckets every minute.
      if (Date.now() >= windowEnd) {
        limits.clear();
        windowEnd = Date.now() + 60000;
      }
      const client = hash(h.get("x-vercel-forwarded-for") ?? "local").toString("hex");
      const n = (limits.get(client) ?? 0) + 1;
      if (n > 120) return status(429);
      limits.set(client, n);
      await rpc(scope, event);
      return status(204);
    } catch {
      return status(503);
    }
  };
}

const handle = activityApi(async (scope, event) => {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
  if (!url || !key) throw new Error("Missing database configuration");
  const fn = event ? "record_activity" : "activity_report";
  const result = await fetch(new URL("/rest/v1/rpc/" + fn, url), {
    method: "POST", headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ scope, event }), signal: AbortSignal.timeout(5000),
  });
  if (!result.ok) throw new Error("Activity request failed");
  if (!event) return result.json();
}, process.env.VERCEL_ENV === "production" ? "production" : "preview");

export default { fetch: handle };
