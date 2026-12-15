-- Fase 6: una anulación es definitiva y las ediciones respetan tanto el
-- día de origen como el día de destino.
create or replace function public.entries_guard_void_state()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if old.voided_at is not null then
    raise exception 'Un movimiento anulado no se puede modificar.';
  end if;

  if new.voided_at is not null then
    new.voided_at = now();
    new.voided_by = auth.uid();
  end if;

  return new;
end;
$$;

create trigger entries_void_state_guard
  before update on public.entries
  for each row execute function public.entries_guard_void_state();

create or replace function public.entries_reject_closed_day()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_source_lock bigint;
  v_target_lock bigint;
begin
  v_target_lock := public.cash_day_lock_key(new.shop_id, new.business_date);

  if tg_op = 'UPDATE' then
    v_source_lock := public.cash_day_lock_key(old.shop_id, old.business_date);

    perform pg_advisory_xact_lock(least(v_source_lock, v_target_lock));

    if v_source_lock <> v_target_lock then
      perform pg_advisory_xact_lock(greatest(v_source_lock, v_target_lock));
    end if;
  else
    perform pg_advisory_xact_lock(v_target_lock);
  end if;

  if (
    tg_op = 'UPDATE'
    and exists (
      select 1
      from public.daily_closes c
      where c.shop_id = old.shop_id
        and c.business_date = old.business_date
        and c.closed_at is not null
    )
  ) or exists (
    select 1
    from public.daily_closes c
    where c.shop_id = new.shop_id
      and c.business_date = new.business_date
      and c.closed_at is not null
  ) then
    raise exception 'La caja de ese día ya está cerrada.';
  end if;

  return new;
end;
$$;
