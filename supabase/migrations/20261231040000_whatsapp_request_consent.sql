-- Optional WhatsApp contact with explicit, versioned consent.
alter table public.requests
  add column if not exists whatsapp_opt_in boolean not null default false,
  add column if not exists whatsapp_opt_in_at timestamptz,
  add column if not exists whatsapp_opt_in_version text;

comment on column public.requests.whatsapp_opt_in is
  'Traveler explicitly allows Ometepe Travel to contact them on WhatsApp for this request.';
comment on column public.requests.whatsapp_opt_in_at is
  'Timestamp at which the traveler accepted WhatsApp contact for this request.';
comment on column public.requests.whatsapp_opt_in_version is
  'Version of the consent wording accepted by the traveler.';
