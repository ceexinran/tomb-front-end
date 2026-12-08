begin;

alter table public."Tomb" add column if not exists app_garden integer;
alter table public."Tomb" add column if not exists app_slot integer;
create unique index if not exists tomb_app_placement_unique
  on public."Tomb" (app_garden, app_slot)
  where app_garden is not null and app_slot is not null;

insert into public."Cemetery" (name)
select v.name from (values ('By the Sea'), ('Among the Hills'), ('The Garden')) v(name)
where not exists (select 1 from public."Cemetery" c where c.name = v.name);

create or replace function public.list_app_memorials()
returns table (id bigint, garden integer, slot integer, name text, epitaph text,
  description text, image_path text, anonymous boolean, mine boolean,
  author_id uuid, author_name text, author_avatar text, author_image text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select t.id, t.app_garden, t.app_slot, t.name, t.epitaph,
    coalesce(t.description, ''), t.image_path, not t.public,
    coalesce(t.user_id = auth.uid(), false),
    case when t.public then t.user_id end,
    case when t.public then coalesce(nullif(u.raw_user_meta_data->>'display_name', ''), 'A visitor') end,
    case when t.public then u.raw_user_meta_data->>'avatar_kind' end,
    case when t.public then u.raw_user_meta_data->>'avatar_url' end,
    t.created_at
  from public."Tomb" t left join auth.users u on u.id = t.user_id
  where t.app_garden between 0 and 2 and t.app_slot between 0 and 5;
$$;
revoke all on function public.list_app_memorials() from public;
grant execute on function public.list_app_memorials() to anon, authenticated;

create or replace function public.create_app_memorial(p_garden integer, p_slot integer,
  p_name text, p_epitaph text, p_description text, p_anonymous boolean, p_image_path text default null)
returns bigint language plpgsql security definer set search_path = ''
as $$
declare cemetery bigint; result_id bigint;
begin
  if auth.uid() is null then raise exception 'Sign in to create a memorial'; end if;
  if p_image_path is not null and not exists (
    select 1 from storage.objects o where o.bucket_id = 'Photo'
      and o.name = p_image_path and o.owner_id = auth.uid()::text
  ) then raise exception 'Invalid photo'; end if;
  if p_garden is null or p_garden not between 0 and 2 or p_slot is null or p_slot not between 0 and 5
    or p_anonymous is null or nullif(btrim(p_name), '') is null or char_length(p_name) > 60
    or nullif(btrim(p_epitaph), '') is null or char_length(p_epitaph) > 200
    or char_length(coalesce(p_description, '')) > 10000 then
    raise exception 'Invalid memorial details';
  end if;
  select c.id into cemetery from public."Cemetery" c
    where c.name = (array['By the Sea','Among the Hills','The Garden'])[p_garden + 1]
    order by c.id limit 1;
  insert into public."Tomb" (name, epitaph, description, image_path, public, user_id, cemetery_id, app_garden, app_slot)
    values (btrim(p_name), btrim(p_epitaph), coalesce(p_description, ''), p_image_path, not p_anonymous,
      auth.uid(), cemetery, p_garden, p_slot) returning id into result_id;
  return result_id;
end;
$$;
revoke all on function public.create_app_memorial(integer, integer, text, text, text, boolean, text) from public, anon;
grant execute on function public.create_app_memorial(integer, integer, text, text, text, boolean, text) to authenticated;

-- Opaque filenames avoid disclosing a user's ID in a public image URL.
drop policy if exists "Memorial photo uploads" on storage.objects;
create policy "Memorial photo uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'Photo' and owner_id = (select auth.uid()::text)
    and name ~ '^memorials/[0-9a-f-]+\.(png|jpg|webp)$');
drop policy if exists "Owners manage memorial photos" on storage.objects;
create policy "Owners manage memorial photos" on storage.objects for select to authenticated
  using (bucket_id = 'Photo' and owner_id = (select auth.uid()::text) and name like 'memorials/%');
drop policy if exists "Owners delete memorial photos" on storage.objects;
create policy "Owners delete memorial photos" on storage.objects for delete to authenticated
  using (bucket_id = 'Photo' and owner_id = (select auth.uid()::text) and name like 'memorials/%');
commit;
