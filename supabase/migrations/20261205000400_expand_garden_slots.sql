-- Preserve existing slots and extend the three API functions to slots 0–11.
begin;
do $$
declare
  fn regprocedure;
  definition text;
begin
  foreach fn in array array[
    'public.list_app_memorials()'::regprocedure,
    'public.create_app_memorial(integer,integer,text,text,text,boolean,text)'::regprocedure,
    'public.list_app_interactions()'::regprocedure
  ] loop
    definition := pg_get_functiondef(fn);
    if position('between 0 and 5' in definition) = 0 then
      raise exception 'Unexpected garden slot validation in %', fn;
    end if;
    execute replace(definition, 'between 0 and 5', 'between 0 and 11');
  end loop;
end $$;
commit;
