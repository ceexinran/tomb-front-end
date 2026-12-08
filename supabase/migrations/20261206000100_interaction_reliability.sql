begin;

alter table public."Sticker_note" add column if not exists request_id uuid;
create unique index if not exists sticker_note_request_unique
  on public."Sticker_note" (user_id, request_id);

create or replace function public.leave_app_note_once(p_tomb bigint, p_text text, p_anonymous boolean, p_request uuid)
returns bigint language plpgsql security definer set search_path = '' as $$
declare result_id bigint;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if p_request is null or nullif(btrim(p_text),'') is null or char_length(p_text) > 5000 or p_anonymous is null then raise exception 'Invalid note'; end if;
  if not exists(select 1 from public."Tomb" where id = p_tomb and app_garden between 0 and 2) then raise exception 'Memorial not found'; end if;
  insert into public."Sticker_note" as existing (tomb_id, user_id, content, public, request_id)
    values (p_tomb, auth.uid(), btrim(p_text), not p_anonymous, p_request)
    on conflict (user_id, request_id) do update set request_id = excluded.request_id
      where existing.tomb_id = excluded.tomb_id and existing.content = excluded.content and existing.public = excluded.public
    returning id into result_id;
  if result_id is null then raise exception 'Request already used'; end if;
  return result_id;
end; $$;
revoke all on function public.leave_app_note_once(bigint,text,boolean,uuid) from public, anon;
grant execute on function public.leave_app_note_once(bigint,text,boolean,uuid) to authenticated;

create table if not exists public.memorial_photo_cleanup (
  path text primary key,
  owner_id uuid not null,
  created_at timestamptz not null default now()
);
alter table public.memorial_photo_cleanup enable row level security;
revoke all on public.memorial_photo_cleanup from public, anon, authenticated;

create or replace function public.track_memorial_photo(p_path text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return false; end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'Photo' and o.name = p_path and o.owner_id = auth.uid()::text)
    then return false; end if;
  insert into public.memorial_photo_cleanup(path, owner_id) values (p_path, auth.uid()) on conflict(path) do nothing;
  return true;
end; $$;
revoke all on function public.track_memorial_photo(text) from public, anon;
grant execute on function public.track_memorial_photo(text) to authenticated;

create or replace function public.delete_owned_memorial(memorial_id bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
declare photo text;
begin
  if auth.uid() is null then return false; end if;
  select image_path into photo from public."Tomb" where id = memorial_id and user_id = auth.uid() for update;
  if not found then return false; end if;
  if photo is not null then
    insert into public.memorial_photo_cleanup (path, owner_id, created_at) values (photo, auth.uid(), now() - interval '10 minutes')
      on conflict (path) do update set created_at = excluded.created_at where memorial_photo_cleanup.owner_id = auth.uid();
  end if;
  delete from public."Flower" where tomb_id = memorial_id;
  delete from public."Sticker_note" where tomb_id = memorial_id;
  delete from public."Tomb" where id = memorial_id and user_id = auth.uid();
  return found;
end; $$;
revoke all on function public.delete_owned_memorial(bigint) from public, anon;
grant execute on function public.delete_owned_memorial(bigint) to authenticated;

create or replace function public.pending_memorial_photos()
returns table(path text) language sql stable security definer set search_path = '' as $$
  select q.path from public.memorial_photo_cleanup q where q.owner_id = auth.uid() and q.created_at <= now() - interval '10 minutes'
    and not exists (select 1 from public."Tomb" t where t.image_path = q.path)
  order by q.created_at limit 50;
$$;
revoke all on function public.pending_memorial_photos() from public, anon;
grant execute on function public.pending_memorial_photos() to authenticated;

create or replace function public.ack_memorial_photo(p_path text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return false; end if;
  if exists (select 1 from storage.objects where bucket_id = 'Photo' and name = p_path) then return false; end if;
  delete from public.memorial_photo_cleanup where path = p_path and owner_id = auth.uid();
  return found;
end; $$;
revoke all on function public.ack_memorial_photo(text) from public, anon;
grant execute on function public.ack_memorial_photo(text) to authenticated;
commit;
