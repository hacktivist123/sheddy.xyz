begin;

create table if not exists public.guest_notes (
  id bigint generated always as identity primary key,
  name text not null check (length(name) <= 28),
  message text not null check (length(message) between 1 and 180),
  created bigint not null default floor(extract(epoch from now()) * 1000),
  hidden boolean not null default false
);
create table if not exists public.guest_limits (
  visitor text primary key,
  expires timestamptz not null
);
alter table public.guest_notes enable row level security;
alter table public.guest_limits enable row level security;
revoke all on public.guest_notes, public.guest_limits from public, anon, authenticated;
grant select, insert on public.guest_notes to service_role;
grant select, insert, delete on public.guest_limits to service_role;

create or replace function public.read_guest_notes(before_id bigint, page_size integer)
returns table (id bigint, name text, message text, created bigint)
language sql stable security invoker set search_path = ''
as $$
  select n.id, n.name, n.message, n.created from public.guest_notes n
  where not n.hidden and n.id < before_id order by n.id desc limit page_size;
$$;

create or replace function public.leave_guest_note(visitor_hash text, author_name text, body text)
returns table (id bigint, name text, message text, created bigint)
language plpgsql security invoker set search_path = ''
as $$
begin
  delete from public.guest_limits where expires <= now();
  -- Only the request that claims this minute can insert a note.
  insert into public.guest_limits values (visitor_hash, now() + interval '1 minute')
    on conflict (visitor) do nothing;
  if found then
    return query insert into public.guest_notes as n (name, message)
      values (author_name, body) returning n.id, n.name, n.message, n.created;
  end if;
end;
$$;

revoke execute on function public.read_guest_notes(bigint, integer), public.leave_guest_note(text, text, text) from public, anon, authenticated;
grant execute on function public.read_guest_notes(bigint, integer), public.leave_guest_note(text, text, text) to service_role;
commit;
