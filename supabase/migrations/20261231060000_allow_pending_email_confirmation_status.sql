alter table public.requests
  drop constraint if exists requests_status_check;

alter table public.requests
  add constraint requests_status_check
  check (status = any (array[
    'pending_email_confirmation'::text,
    'received'::text,
    'reviewing'::text,
    'available'::text,
    'proposal_sent'::text,
    'accepted'::text,
    'payment_pending'::text,
    'payment_submitted'::text,
    'payment_confirmed'::text,
    'confirmed'::text,
    'completed'::text,
    'cancelled'::text,
    'not_available'::text,
    'expired'::text
  ]));
