create or replace function public.today_art()
returns date
language sql
stable
security invoker
as $$
  select public.business_date_art(now());
$$;

revoke all on function public.today_art() from public, anon;
grant execute on function public.today_art() to authenticated;
