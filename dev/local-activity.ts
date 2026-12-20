import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { activityApi } from "../api/activity.ts";

export function localActivity(path?: string) {
  const db = new PGlite(path);
  const ready = db.exec(`
    do $$ begin
      if not exists (select from pg_roles where rolname = 'service_role') then
        create role anon;
        create role authenticated;
        create role service_role bypassrls;
      end if;
    end $$;
    ${readFileSync("supabase/migrations/20261219010000_activity.sql", "utf8")}
    set role service_role;
  `);
  const handle = activityApi(async (scope, event) => {
    await ready;
    if (event) return db.query("select public.record_activity($1,$2)", [scope, JSON.stringify(event)]);
    return (await db.query<{ report: unknown }>("select public.activity_report($1) as report", [scope])).rows[0].report;
  }, "local");
  return { db, handle, ready };
}
