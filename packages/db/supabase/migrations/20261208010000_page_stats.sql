-- HoneyMoney — page statistics without cookies or personal data: daily counters per page and
-- headline variant (A/B). Only the server writes them; owners read their own.

create table public.page_stats (
  page_id uuid not null references public.pages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  variant text not null default 'a' check (variant in ('a', 'b')),
  views integer not null default 0 check (views >= 0),
  clicks integer not null default 0 check (clicks >= 0),
  primary key (page_id, day, variant)
);

create index page_stats_user_day_idx on public.page_stats (user_id, day desc);

alter table public.page_stats enable row level security;

create policy "page_stats: read own" on public.page_stats
  for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.page_stats from anon, authenticated;
grant select on public.page_stats to authenticated;

-- Count a view or a click on a published page. Service role only (called by the web server).
create function public.record_page_event(p_slug text, p_variant text, p_kind text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_variant not in ('a', 'b') or p_kind not in ('view', 'click') then
    raise exception 'invalid event' using errcode = '22023';
  end if;
  insert into public.page_stats as s (page_id, user_id, day, variant, views, clicks)
  select pg.id, pg.user_id, (now() at time zone 'America/Sao_Paulo')::date, p_variant,
         (p_kind = 'view')::int, (p_kind = 'click')::int
  from public.pages pg
  where pg.slug = p_slug and pg.published_at is not null
  on conflict (page_id, day, variant) do update
    set views = s.views + excluded.views,
        clicks = s.clicks + excluded.clicks;
end;
$$;

revoke all on function public.record_page_event(text, text, text) from public, anon, authenticated;
grant execute on function public.record_page_event(text, text, text) to service_role;
