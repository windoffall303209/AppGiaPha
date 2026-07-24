create or replace function public.search_families(
  search_term text,
  result_limit integer default 10
)
returns table (
  id uuid,
  code text,
  name text,
  origin text,
  founded_year integer,
  description text
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    families.id,
    families.code,
    families.name,
    families.origin,
    families.founded_year,
    families.description
  from public.families
  where auth.uid() is not null
    and length(trim(search_term)) > 0
    and (
      families.code ilike '%' || trim(search_term) || '%'
      or families.name ilike '%' || trim(search_term) || '%'
      or families.origin ilike '%' || trim(search_term) || '%'
    )
  order by
    case when lower(families.code) = lower(trim(search_term)) then 0 else 1 end,
    families.name
  limit least(greatest(result_limit, 1), 20);
$$;

revoke all on function public.search_families(text, integer) from public;
grant execute on function public.search_families(text, integer) to authenticated;
