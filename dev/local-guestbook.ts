import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import type { Guestbook, Note } from "../api/notes.ts";

export function localGuestbook(path?: string) {
  const db = new PGlite(path);
  const schema = readFileSync(
    "supabase/migrations/20261219000000_guestbook.sql",
    "utf8",
  );
  const ready = db.exec(`
    do $$ begin
      if not exists (select from pg_roles where rolname = 'service_role') then
        create role anon;
        create role authenticated;
        create role service_role bypassrls;
      end if;
    end $$;
    ${schema}
  `);
  const store: Guestbook = {
    async read(before, size) {
      await ready;
      return (
        await db.query<Note>("select * from public.read_guest_notes($1,$2)", [
          before,
          size,
        ])
      ).rows;
    },
    async leave(visitor, name, message) {
      await ready;
      return (
        await db.query<Note>(
          "select * from public.leave_guest_note($1,$2,$3)",
          [visitor, name, message],
        )
      ).rows;
    },
  };
  return { db, store, ready };
}
