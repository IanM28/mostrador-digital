-- Serializa cierres y movimientos únicamente por local y día.
-- Evita que el cierre de un tenant bloquee escrituras de otros locales.
create or replace function public.cash_day_lock_key(
  p_shop uuid,
  p_business_date date
)
returns bigint
language sql
immutable
security invoker
set search_path = public
as $$
  select hashtextextended(p_shop::text || ':' || p_business_date::text, 0);
$$;

revoke all on function public.cash_day_lock_key(uuid, date) from public, anon;
grant execute on function public.cash_day_lock_key(uuid, date) to authenticated;

create or replace function public.entries_reject_closed_day()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(
    public.cash_day_lock_key(new.shop_id, new.business_date)
  );

  if exists (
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

create or replace function public.close_day(
  p_shop uuid,
  p_business_date date,
  p_opening_cash_cents bigint,
  p_counted_cash_cents bigint
)
returns public.daily_closes
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_expected_cash_cents bigint;
  v_close public.daily_closes;
begin
  if not public.is_owner(p_shop) then
    raise exception 'Solo el dueño puede cerrar la caja.';
  end if;

  if p_business_date > public.today_art() then
    raise exception 'No se puede cerrar una fecha futura.';
  end if;

  if p_opening_cash_cents < 0 or p_counted_cash_cents < 0 then
    raise exception 'El fondo y el efectivo contado no pueden ser negativos.';
  end if;

  perform pg_advisory_xact_lock(
    public.cash_day_lock_key(p_shop, p_business_date)
  );

  select
    p_opening_cash_cents
    + coalesce(sum(e.amount_cents) filter (
      where e.kind = 'venta' and e.payment_method = 'efectivo'
    ), 0)
    - coalesce(sum(e.amount_cents) filter (
      where e.kind = 'egreso' and e.payment_method = 'efectivo'
    ), 0)
  into v_expected_cash_cents
  from public.entries e
  where e.shop_id = p_shop
    and e.business_date = p_business_date
    and e.voided_at is null;

  insert into public.daily_closes (
    shop_id,
    business_date,
    opening_cash_cents,
    counted_cash_cents,
    expected_cash_cents,
    difference_cents,
    closed_at,
    closed_by
  )
  values (
    p_shop,
    p_business_date,
    p_opening_cash_cents,
    p_counted_cash_cents,
    v_expected_cash_cents,
    p_counted_cash_cents - v_expected_cash_cents,
    now(),
    auth.uid()
  )
  on conflict (shop_id, business_date) do update
  set
    opening_cash_cents = excluded.opening_cash_cents,
    counted_cash_cents = excluded.counted_cash_cents,
    expected_cash_cents = excluded.expected_cash_cents,
    difference_cents = excluded.difference_cents,
    closed_at = excluded.closed_at,
    closed_by = excluded.closed_by
  where public.daily_closes.closed_at is null
  returning * into v_close;

  if v_close.id is null then
    raise exception 'La caja de ese día ya está cerrada.';
  end if;

  return v_close;
end;
$$;
