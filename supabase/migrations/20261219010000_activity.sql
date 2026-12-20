create table if not exists public.portfolio_views (
  space text not null, page text not null, token text not null,
  day date not null default (now() at time zone 'UTC')::date,
  source text not null default '', halfway boolean not null default false, finished boolean not null default false,
  played boolean not null default false, projects text[] not null default '{}',
  primary key(space, page, token)
);
create index if not exists portfolio_views_day on public.portfolio_views(space,day);

create table if not exists public.margin_marks (
  space text not null, page text not null, token text not null,
  day date not null default (now() at time zone 'UTC')::date,
  choice text not null check (choice in ('love','learn','try')),
  primary key(space,page,token)
);
alter table public.portfolio_views enable row level security;
alter table public.margin_marks enable row level security;
revoke all on public.portfolio_views, public.margin_marks from public, anon, authenticated;
grant select, insert, update, delete on public.portfolio_views, public.margin_marks to service_role;

create or replace function public.record_activity(scope text, event jsonb)
returns void language plpgsql set search_path = '' as $$
declare
  kind text := event->>'kind';
  val text := event->>'value';
  path text := event->>'page';
  key text := event->>'id';
begin
  if kind = 'mark' then
    if val = '' then
      delete from public.margin_marks where space=scope and page=path and token=key;
    else
      insert into public.margin_marks(space,page,token,choice) values(scope,path,key,val)
      on conflict(space,page,token) do update set choice=excluded.choice, day=excluded.day
      where margin_marks.choice <> excluded.choice;
    end if;
    return;
  end if;
  -- Playback or a quick click can arrive before the initial page view.
  insert into public.portfolio_views(space,page,token,source,halfway,finished,played,projects)
  values(scope,path,key,case when kind='view' then val else '' end,kind in ('half','finish'),kind='finish',kind='play',
    case when kind='project' then array[val] else '{}'::text[] end)
  on conflict(space,page,token) do update set
    source=case when kind='view' then val else portfolio_views.source end,
    halfway=portfolio_views.halfway or excluded.halfway,
    finished=portfolio_views.finished or excluded.finished,
    played=portfolio_views.played or excluded.played,
    projects=case when kind='project' and not val=any(portfolio_views.projects)
      then array_append(portfolio_views.projects,val) else portfolio_views.projects end;
end $$;

create or replace function public.activity_report(scope text)
returns jsonb language sql stable set search_path = '' as $$
with period as (select (now() at time zone 'UTC')::date - 29 as first_day),
v as (select portfolio_views.* from public.portfolio_views,period where space=scope and day>=first_day),
m as (select page,count(*) filter(where choice='love') love,count(*) filter(where choice='learn') learn,
  count(*) filter(where choice='try') as "try" from public.margin_marks,period
  where space=scope and day>=first_day group by page),
a as (select page,count(*) as views,count(*) filter(where halfway) halfway,count(*) filter(where finished) as finished,
  count(*) filter(where played) as played from v where page like '/blog/%' group by page),
articles as (select page,coalesce(views,0) views,coalesce(halfway,0) halfway,coalesce(finished,0) finished,coalesce(played,0) played,
  coalesce(love,0) love,coalesce(learn,0) learn,coalesce("try",0) as "try" from a full join m using(page)),
days as (select first_day+i as day,count(v.token) views from period cross join generate_series(0,29) i
  left join v on v.day=first_day+i group by first_day,i),
sources as (select source,count(*) views from v where source<>'' group by source order by views desc limit 20),
projects as (select project,count(*) clicks from v cross join lateral unnest(projects) project group by project)
select jsonb_build_object('environment',scope,'days',(select jsonb_agg(days order by day) from days),
  'articles',coalesce((select jsonb_agg(articles order by views desc,page) from articles),'[]'),
  'sources',coalesce((select jsonb_agg(sources order by views desc) from sources),'[]'),
  'projects',coalesce((select jsonb_agg(projects order by clicks desc) from projects),'[]'))
$$;
revoke all on function public.record_activity(text,jsonb), public.activity_report(text) from public,anon,authenticated;
grant execute on function public.record_activity(text,jsonb), public.activity_report(text) to service_role;
