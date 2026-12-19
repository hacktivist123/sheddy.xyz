import { createHmac } from "node:crypto";

const pageSize = 20;

function reply(status: number, data: unknown) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export type Note = {
  id: number;
  name: string;
  message: string;
  created: number;
};
export interface Guestbook {
  read(before: number, size: number): Promise<Note[]>;
  leave(visitor: string, name: string, message: string): Promise<Note[]>;
}

function supabase(url: string, key: string): Guestbook {
  async function rpc(
    fn: string,
    args: Record<string, string | number>,
  ): Promise<Note[]> {
    const response = await fetch(new URL("/rest/v1/rpc/" + fn, url), {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    if (!response.ok) throw new Error("Guestbook request failed");
    return response.json();
  }
  return {
    read: (before_id, page_size) =>
      rpc("read_guest_notes", { before_id, page_size }),
    leave: (visitor_hash, author_name, body) =>
      rpc("leave_guest_note", { visitor_hash, author_name, body }),
  };
}

export function notesApi(db: Guestbook, secret: string) {
  return async (request: Request, ip: string) => {
    const url = new URL(request.url);
    try {
      if (request.method === "GET") {
        const before = Number(
          url.searchParams.get("before") ?? Number.MAX_SAFE_INTEGER,
        );
        if (!Number.isSafeInteger(before) || before < 1) return reply(400, {});
        const rows = await db.read(before, pageSize + 1);
        return reply(200, {
          notes: rows.slice(0, pageSize),
          more: rows.length > pageSize,
        });
      }
      if (request.method !== "POST") return reply(405, {});
      if (request.headers.get("origin") !== url.origin) return reply(403, {});
      if (
        request.headers.get("content-type")?.split(";")[0] !==
        "application/json"
      )
        return reply(415, {});
      if (Number(request.headers.get("content-length")) > 4096)
        return reply(413, {});
      const data = await request.json().catch(() => null);
      if (
        typeof data?.message !== "string" ||
        typeof data.name !== "string" ||
        data.website !== ""
      )
        return reply(400, {});
      const message = data.message.trim();
      const name = data.name.trim();
      if (
        !message ||
        message.length > 180 ||
        name.length > 28 ||
        /[\r\n]/.test(name)
      )
        return reply(400, {});
      if (/https?:\/\/|www\./i.test(message + " " + name))
        return reply(400, { error: "Please leave links out of your note." });
      const visitor = createHmac("sha256", secret).update(ip).digest("hex");
      const [note] = await db.leave(visitor, name, message);
      if (!note)
        return reply(429, {
          error: "Please wait a minute before leaving another note.",
        });
      return reply(201, { note });
    } catch {
      return reply(503, {});
    }
  };
}

let handle: ReturnType<typeof notesApi> | undefined;
export default {
  async fetch(request: Request) {
    const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: token } = process.env;
    if (!url || !token) return reply(503, {});
    handle ??= notesApi(supabase(url, token), token);
    return handle(
      request,
      request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
        "unknown",
    );
  },
};
