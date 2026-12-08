-- Existing records remain in place. Public access will be added through a
-- separate, privacy-safe API when memorials are connected to the application.
begin;

alter table public."Tomb" enable row level security;
alter table public."Flower" enable row level security;
alter table public."Sticker_note" enable row level security;

-- A user may inspect their own memorials, including anonymously shared ones.
-- No client can read other owners' raw rows or their author IDs.
drop policy if exists "Owners can read their memorials" on public."Tomb";
create policy "Owners can read their memorials" on public."Tomb"
  for select to authenticated using (user_id = (select auth.uid()));

-- Remove a memorial and its dependants atomically, only for its owner.
-- The child tables have no direct client policies until their own API exists.
create or replace function public.delete_owned_memorial(memorial_id bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return false;
  end if;

  perform 1 from public."Tomb"
    where id = memorial_id and user_id = auth.uid() for update;
  if not found then
    return false;
  end if;

  delete from public."Flower" where tomb_id = memorial_id;
  delete from public."Sticker_note" where tomb_id = memorial_id;
  delete from public."Tomb" where id = memorial_id and user_id = auth.uid();
  return found;
end;
$$;
revoke all on function public.delete_owned_memorial(bigint) from public, anon;
grant execute on function public.delete_owned_memorial(bigint) to authenticated;

commit;
