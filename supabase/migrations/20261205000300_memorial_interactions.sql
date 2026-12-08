begin;
alter table public."Tomb" add column if not exists cleaned_at timestamptz not null default now();
alter table public."Flower" add column if not exists local_day date not null default ((now() at time zone 'America/New_York')::date);
create unique index if not exists flower_once_per_day on public."Flower" (tomb_id, user_id, local_day);

create or replace function public.list_app_interactions()
returns table (tomb_id bigint, flowers bigint, flower_today boolean, cleaned_at timestamptz, notes jsonb)
language sql stable security definer set search_path = '' as $$
select t.id, (select count(*) from public."Flower" f where f.tomb_id = t.id),
  exists(select 1 from public."Flower" f where f.tomb_id = t.id and f.user_id = auth.uid() and f.local_day = (now() at time zone 'America/New_York')::date),
  t.cleaned_at,
  coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'text', n.content, 'anonymous', not n.public,
    'mine', coalesce(n.user_id = auth.uid(), false), 'author', case when n.public then jsonb_build_object(
      'id', n.user_id, 'name', coalesce(nullif(u.raw_user_meta_data->>'display_name',''), 'A visitor'),
      'avatar', coalesce(u.raw_user_meta_data->>'avatar_kind','flower'), 'image', coalesce(u.raw_user_meta_data->>'avatar_url','')) else null end)
    order by n.created_at, n.id) from public."Sticker_note" n left join auth.users u on u.id = n.user_id where n.tomb_id = t.id), '[]'::jsonb)
from public."Tomb" t where t.app_garden between 0 and 2 and t.app_slot between 0 and 5;
$$;
revoke all on function public.list_app_interactions() from public;
grant execute on function public.list_app_interactions() to anon, authenticated;

create or replace function public.leave_app_flower(p_tomb bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if not exists(select 1 from public."Tomb" where id = p_tomb and app_garden between 0 and 2) then raise exception 'Memorial not found'; end if;
  insert into public."Flower" (tomb_id, user_id) values (p_tomb, auth.uid()) on conflict (tomb_id, user_id, local_day) do nothing;
  return found;
end; $$;
revoke all on function public.leave_app_flower(bigint) from public, anon;
grant execute on function public.leave_app_flower(bigint) to authenticated;

create or replace function public.leave_app_note(p_tomb bigint, p_text text, p_anonymous boolean) returns bigint
language plpgsql security definer set search_path = '' as $$
declare result_id bigint;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if nullif(btrim(p_text),'') is null or char_length(p_text) > 5000 or p_anonymous is null then raise exception 'Invalid note'; end if;
  if not exists(select 1 from public."Tomb" where id = p_tomb and app_garden between 0 and 2) then raise exception 'Memorial not found'; end if;
  insert into public."Sticker_note" (tomb_id, user_id, content, public) values (p_tomb, auth.uid(), btrim(p_text), not p_anonymous) returning id into result_id;
  return result_id;
end; $$;
revoke all on function public.leave_app_note(bigint, text, boolean) from public, anon;
grant execute on function public.leave_app_note(bigint, text, boolean) to authenticated;

create or replace function public.remove_app_note(p_note bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  delete from public."Sticker_note" where id = p_note and user_id = auth.uid(); return found;
end; $$;
revoke all on function public.remove_app_note(bigint) from public, anon;
grant execute on function public.remove_app_note(bigint) to authenticated;

create or replace function public.clean_app_memorial(p_tomb bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  update public."Tomb" set cleaned_at = now() where id = p_tomb and app_garden between 0 and 2 and cleaned_at <= now() - interval '24 hours'; return found;
end; $$;
revoke all on function public.clean_app_memorial(bigint) from public, anon;
grant execute on function public.clean_app_memorial(bigint) to authenticated;
commit;
