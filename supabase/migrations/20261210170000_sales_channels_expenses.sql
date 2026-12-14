-- Personalización Pollería El Pibe: categorías de egreso y canal de venta.
-- Renombrar el valor conserva automáticamente las filas históricas.
alter type public.expense_category
  rename value 'operativo' to 'insumos';

alter type public.expense_category
  add value if not exists 'sueldos' after 'insumos';

comment on type public.expense_category is
  'mercaderia: compras a proveedores. insumos: bolsas, limpieza y consumibles. sueldos: pagos al personal.';

create type public.sales_channel as enum ('local', 'mayorista');

alter table public.entries
  add column sales_channel public.sales_channel;

update public.entries
set sales_channel = 'local'
where kind = 'venta';

alter table public.entries
  add constraint entries_sales_channel_matches_kind check (
    (kind = 'venta' and sales_channel is not null)
    or (kind = 'egreso' and sales_channel is null)
  );

comment on column public.entries.sales_channel is
  'Canal comercial de las ventas. Es nulo para egresos.';

drop function public.period_summary(uuid, date, date);

create function public.period_summary(
  p_shop uuid,
  p_from date,
  p_to date
)
returns table (
  kind public.entry_kind,
  payment_method public.payment_method,
  category public.expense_category,
  sales_channel public.sales_channel,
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
    e.sales_channel,
    count(*)::bigint,
    coalesce(sum(e.amount_cents), 0)::bigint
  from public.entries e
  where e.shop_id = p_shop
    and e.business_date between p_from and p_to
    and e.voided_at is null
  group by e.kind, e.payment_method, e.category, e.sales_channel;
$$;

revoke all on function public.period_summary(uuid, date, date)
  from public, anon;
grant execute on function public.period_summary(uuid, date, date)
  to authenticated;
