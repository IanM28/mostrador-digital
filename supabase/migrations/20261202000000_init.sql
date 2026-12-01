-- Libro de caja v1 — Pollería El Pibe (Crespo, Entre Ríos)
--
-- Montos en centavos de peso argentino.
-- business_date es el día en America/Argentina/Buenos_Aires, calculado
-- en el servidor a partir de occurred_at. Una venta de las 22:00 queda
-- en ese día, y no en el día siguiente que marcaría UTC.
--
-- mercado_pago agrupa Mercado Pago, transferencia y QR.
-- tarjeta agrupa débito y crédito.
-- Esas dos familias no entran al efectivo del cajón.
--
-- No hay DELETE sobre movimientos: se anulan.
-- La app usa la anon key. La service_role no sale del panel de Supabase.
-- RLS no se fuerza sobre el owner: las funciones security definer tienen
-- que poder leer shop_members, y la API entra como anon o authenticated.

create extension if not exists pgcrypto;

create type public.member_role as enum ('dueno', 'mostrador');
create type public.payment_method as enum ('efectivo', 'mercado_pago', 'tarjeta');
create type public.entry_kind as enum ('venta', 'egreso');
create type public.expense_category as enum ('mercaderia', 'operativo');

comment on type public.payment_method is
  'efectivo entra al cajón. mercado_pago agrupa Mercado Pago, transferencia y QR. tarjeta agrupa débito y crédito.';

comment on type public.expense_category is
  'mercaderia: compras a proveedores. operativo: bolsas, limpieza, insumos, servicios.';

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  timezone text not null default 'America/Argentina/Buenos_Aires',
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  created_at timestamptz not null default now()
);

create table public.shop_members (
  shop_id uuid not null references public.shops (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);

create index shop_members_user_idx on public.shop_members (user_id);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  kind public.entry_kind not null,
  amount_cents bigint not null check (amount_cents > 0),
  payment_method public.payment_method not null,
  category public.expense_category,
  note text check (note is null or char_length(note) <= 280),
  occurred_at timestamptz not null default now(),
  business_date date not null
    default ((now() at time zone 'America/Argentina/Buenos_Aires')::date),
  created_by uuid not null references public.profiles (id),
  voided_at timestamptz,
  voided_by uuid references public.profiles (id),
  void_reason text check (void_reason is null or char_length(void_reason) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint entries_category_matches_kind check (
    (kind = 'venta' and category is null)
    or (kind = 'egreso' and category is not null)
  ),
  constraint entries_void_is_complete check (
    (voided_at is null and voided_by is null and void_reason is null)
    or (voided_at is not null and voided_by is not null)
  )
);

-- Un local hace unos cientos de movimientos por día. Este índice alcanza
-- para el cierre y para los rangos. No hace falta indexar cada filtro.
create index entries_shop_date_idx
  on public.entries (shop_id, business_date)
  where voided_at is null;

create table public.daily_closes (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  business_date date not null,
  opening_cash_cents bigint not null default 0 check (opening_cash_cents >= 0),
  counted_cash_cents bigint check (counted_cash_cents is null or counted_cash_cents >= 0),
  expected_cash_cents bigint,
  difference_cents bigint,
  notes text check (notes is null or char_length(notes) <= 280),
  closed_at timestamptz,
  closed_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, business_date),
  constraint daily_closes_snapshot_together check (
    (
      closed_at is null
      and expected_cash_cents is null
      and difference_cents is null
    )
    or (
      closed_at is not null
      and closed_by is not null
      and expected_cash_cents is not null
      and difference_cents is not null
      and counted_cash_cents is not null
    )
  )
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger entries_updated_at
  before update on public.entries
  for each row execute function public.set_updated_at();

create trigger daily_closes_updated_at
  before update on public.daily_closes
  for each row execute function public.set_updated_at();

create or replace function public.business_date_art(p_at timestamptz)
returns date
language sql
immutable
as $$
  select (p_at at time zone 'America/Argentina/Buenos_Aires')::date;
$$;

-- La fecha del movimiento sale del reloj del servidor, no del de la tablet.
create or replace function public.entries_set_business_date()
returns trigger
language plpgsql
as $$
begin
  if new.occurred_at is null then
    new.occurred_at = now();
  end if;
  new.business_date = public.business_date_art(new.occurred_at);
  return new;
end;
$$;

create trigger entries_business_date
  before insert or update of occurred_at on public.entries
  for each row execute function public.entries_set_business_date();

-- El autor sale de la sesión. El cliente no puede firmar un movimiento
-- con el usuario del otro.
create or replace function public.entries_set_author()
returns trigger
language plpgsql
as $$
begin
  new.created_by = auth.uid();
  return new;
end;
$$;

create trigger entries_set_author
  before insert on public.entries
  for each row execute function public.entries_set_author();

create or replace function public.entries_lock_identity()
returns trigger
language plpgsql
as $$
begin
  if new.id <> old.id
    or new.shop_id <> old.shop_id
    or new.created_by <> old.created_by
  then
    raise exception 'id, shop and author are fixed';
  end if;
  return new;
end;
$$;

create trigger entries_lock_identity
  before update on public.entries
  for each row execute function public.entries_lock_identity();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_member(p_shop uuid)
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
  );
$$;

create or replace function public.shares_shop(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.shop_members mine
    join public.shop_members theirs
      on theirs.shop_id = mine.shop_id
    where mine.user_id = auth.uid()
      and theirs.user_id = p_user
  );
$$;

revoke all on function public.is_member(uuid) from public;
revoke all on function public.shares_shop(uuid) from public;
grant execute on function public.is_member(uuid) to authenticated;
grant execute on function public.shares_shop(uuid) to authenticated;

alter table public.shops enable row level security;
alter table public.profiles enable row level security;
alter table public.shop_members enable row level security;
alter table public.entries enable row level security;
alter table public.daily_closes enable row level security;

create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.shares_shop(id));

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy shops_select_member on public.shops
  for select to authenticated
  using (public.is_member(id));

-- El alta de miembros se hace desde el SQL editor (salta RLS).
-- En la v1 no hay pantalla de usuarios.
create policy members_select on public.shop_members
  for select to authenticated
  using (public.is_member(shop_id));

create policy entries_select on public.entries
  for select to authenticated
  using (public.is_member(shop_id));

create policy entries_insert on public.entries
  for insert to authenticated
  with check (
    public.is_member(shop_id)
    and created_by = auth.uid()
  );

-- Dueño y mostrador pueden corregir y anular. El rol queda guardado
-- para restringir al mostrador en una versión siguiente.
create policy entries_update on public.entries
  for update to authenticated
  using (public.is_member(shop_id))
  with check (public.is_member(shop_id));

create policy closes_select on public.daily_closes
  for select to authenticated
  using (public.is_member(shop_id));

create policy closes_insert on public.daily_closes
  for insert to authenticated
  with check (public.is_member(shop_id));

create policy closes_update on public.daily_closes
  for update to authenticated
  using (public.is_member(shop_id))
  with check (public.is_member(shop_id));

-- security invoker: vale la RLS de entries. Un rango de un año se agrega
-- en Postgres y a la tablet viajan solo los totales.
create or replace function public.period_summary(
  p_shop uuid,
  p_from date,
  p_to date
)
returns table (
  kind public.entry_kind,
  payment_method public.payment_method,
  category public.expense_category,
  tx_count bigint,
  total_cents bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    e.kind,
    e.payment_method,
    e.category,
    count(*)::bigint,
    coalesce(sum(e.amount_cents), 0)::bigint
  from public.entries e
  where e.shop_id = p_shop
    and e.business_date between p_from and p_to
    and e.voided_at is null
  group by e.kind, e.payment_method, e.category;
$$;

create or replace function public.daily_totals(
  p_shop uuid,
  p_from date,
  p_to date
)
returns table (
  business_date date,
  sales_cents bigint,
  expenses_cents bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    e.business_date,
    coalesce(sum(e.amount_cents) filter (where e.kind = 'venta'), 0)::bigint,
    coalesce(sum(e.amount_cents) filter (where e.kind = 'egreso'), 0)::bigint
  from public.entries e
  where e.shop_id = p_shop
    and e.business_date between p_from and p_to
    and e.voided_at is null
  group by e.business_date
  order by e.business_date;
$$;

revoke all on function public.business_date_art(timestamptz) from public, anon;
grant execute on function public.business_date_art(timestamptz) to authenticated;

revoke all on function public.period_summary(uuid, date, date) from public, anon;
revoke all on function public.daily_totals(uuid, date, date) from public, anon;
grant execute on function public.period_summary(uuid, date, date) to authenticated;
grant execute on function public.daily_totals(uuid, date, date) to authenticated;

revoke all on table public.shops from anon;
revoke all on table public.profiles from anon;
revoke all on table public.shop_members from anon;
revoke all on table public.entries from anon;
revoke all on table public.daily_closes from anon;

revoke delete on table public.entries from authenticated, anon;
revoke delete on table public.daily_closes from authenticated, anon;
revoke insert, update, delete on table public.shops from authenticated, anon;
revoke insert, delete on table public.shop_members from authenticated, anon;
revoke insert, delete on table public.profiles from authenticated, anon;

grant select on table public.shops to authenticated;
grant select, update on table public.profiles to authenticated;
grant select on table public.shop_members to authenticated;
grant select, insert, update on table public.entries to authenticated;
grant select, insert, update on table public.daily_closes to authenticated;

insert into public.shops (id, name)
values ('c1e5b000-0000-4000-8000-000000000001', 'Pollería El Pibe');

-- Después de crear los dos usuarios en Authentication → Users:
--
-- insert into public.shop_members (shop_id, user_id, role)
-- values
--   ('c1e5b000-0000-4000-8000-000000000001', '<uuid dueño>', 'dueno'),
--   ('c1e5b000-0000-4000-8000-000000000001', '<uuid mostrador>', 'mostrador');
--
-- Ejemplo para comprobar el arqueo a mano (centavos):
--   fondo                         2.000.000
--   venta efectivo                8.000.000
--   venta mercado_pago            4.500.000
--   venta tarjeta                 1.500.000
--   egreso operativo en efectivo    200.000
--   egreso mercaderia en mp       3.000.000
--   esperado = 2.000.000 + 8.000.000 − 200.000 = 9.800.000  ($98.000)
--   si cuentan 9.750.000, diferencia = −50.000              (−$500)
--   resultado de caja = 14.000.000 − 3.200.000 = 10.800.000 ($108.000)
