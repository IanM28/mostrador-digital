-- Cargas retroactivas desde Cierres con trazabilidad separada de la nota.
create type public.entry_source as enum ('cash_day', 'close_adjustment');

alter table public.entries
  add column source public.entry_source not null default 'cash_day',
  add column source_reason text;

alter table public.entries
  add constraint entries_source_reason_matches_source check (
    (
      source = 'cash_day'
      and source_reason is null
    )
    or (
      source = 'close_adjustment'
      and source_reason is not null
      and char_length(btrim(source_reason)) between 1 and 280
    )
  );

comment on column public.entries.source is
  'cash_day: carga habitual; close_adjustment: alta retroactiva desde Cierres.';
comment on column public.entries.source_reason is
  'Justificación obligatoria e inmutable para cargas desde Cierres.';

create or replace function public.entries_validate_source_insert()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.source = 'close_adjustment' then
    if not public.is_owner(new.shop_id) then
      raise exception 'Solo el dueño puede cargar movimientos desde Cierres.';
    end if;

    new.source_reason := btrim(new.source_reason);

    if new.source_reason is null or char_length(new.source_reason) = 0 then
      raise exception 'La justificación es obligatoria.';
    end if;
  else
    new.source_reason := null;
  end if;

  return new;
end;
$$;

create trigger entries_source_insert_guard
  before insert on public.entries
  for each row execute function public.entries_validate_source_insert();

create or replace function public.entries_lock_source_trace()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.source is distinct from old.source
    or new.source_reason is distinct from old.source_reason
  then
    raise exception 'El origen y la justificación del movimiento son inmutables.';
  end if;

  return new;
end;
$$;

create trigger entries_source_trace_guard
  before update on public.entries
  for each row execute function public.entries_lock_source_trace();

drop policy entries_insert on public.entries;

create policy entries_insert on public.entries
  for insert to authenticated
  with check (
    public.is_member(shop_id)
    and created_by = auth.uid()
    and (
      source = 'cash_day'
      or (source = 'close_adjustment' and public.is_owner(shop_id))
    )
  );
