create or replace function public.is_owner(p_shop uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.shop_members m
    where m.shop_id = p_shop
      and m.user_id = auth.uid()
      and m.role = 'dueno'
  );
$$;

revoke all on function public.is_owner(uuid) from public, anon;
grant execute on function public.is_owner(uuid) to authenticated;

drop policy if exists closes_insert on public.daily_closes;
drop policy if exists closes_update on public.daily_closes;

create policy closes_insert_owner on public.daily_closes
  for insert to authenticated
  with check (public.is_owner(shop_id));

create policy closes_update_owner on public.daily_closes
  for update to authenticated
  using (public.is_owner(shop_id))
  with check (public.is_owner(shop_id));

create or replace function public.entries_reject_closed_day()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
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

create trigger entries_closed_day_guard
  before insert or update on public.entries
  for each row execute function public.entries_reject_closed_day();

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

  -- Evita que una carga concurrente quede entre el resumen y la foto del cierre.
  lock table public.entries in share mode;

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

revoke all on function public.close_day(uuid, date, bigint, bigint)
  from public, anon;
grant execute on function public.close_day(uuid, date, bigint, bigint)
  to authenticated;
