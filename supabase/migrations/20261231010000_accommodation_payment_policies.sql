-- Configuración de cobro por alojamiento.
-- La primera fase usa pago directo al alojamiento; no almacena tarjetas ni
-- convierte a Ometepe Travel en recaudador.

alter table public.accommodations
  add column if not exists deposit_type text not null default 'none',
  add column if not exists deposit_amount numeric,
  add column if not exists payment_methods text[] not null default '{}',
  add column if not exists payment_due_hours integer not null default 24,
  add column if not exists payment_instructions text;

alter table public.accommodation_policies
  add column if not exists deposit_type text not null default 'none',
  add column if not exists deposit_amount numeric,
  add column if not exists payment_methods text[] not null default '{}',
  add column if not exists payment_due_hours integer not null default 24,
  add column if not exists payment_instructions text;

update public.accommodations
set deposit_type = case
  when deposit_required and deposit_percent is not null then 'percentage'
  when deposit_required then 'custom'
  else 'none'
end
where deposit_type = 'none' and deposit_required;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'accommodations_deposit_type_check') then
    alter table public.accommodations add constraint accommodations_deposit_type_check
      check (deposit_type in ('none','fixed','percentage','first_night','full','custom'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'accommodation_policies_deposit_type_check') then
    alter table public.accommodation_policies add constraint accommodation_policies_deposit_type_check
      check (deposit_type in ('none','fixed','percentage','first_night','full','custom'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'accommodations_payment_due_hours_check') then
    alter table public.accommodations add constraint accommodations_payment_due_hours_check
      check (payment_due_hours between 0 and 720);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'accommodation_policies_payment_due_hours_check') then
    alter table public.accommodation_policies add constraint accommodation_policies_payment_due_hours_check
      check (payment_due_hours between 0 and 720);
  end if;
end $$;

comment on column public.accommodations.deposit_type is 'none, fixed, percentage, first_night, full or custom; payment is currently direct to the provider.';
comment on column public.accommodations.payment_methods is 'Methods offered directly by the accommodation; never stores card data.';
comment on column public.accommodations.payment_instructions is 'Instructions shown after the provider sends a proposal, not on the public catalog.';
