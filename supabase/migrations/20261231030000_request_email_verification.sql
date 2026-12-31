-- Email verification gate for public requests.
-- A request is not operationally received until the traveler verifies the email.

alter table public.requests
  add column if not exists email_verification_code_hash text,
  add column if not exists email_verification_token_hash text,
  add column if not exists email_verification_expires_at timestamptz,
  add column if not exists email_verification_attempts integer not null default 0,
  add column if not exists email_verification_sent_at timestamptz,
  add column if not exists email_verification_resend_count integer not null default 0,
  add column if not exists email_verified_at timestamptz;

create index if not exists requests_pending_email_idx
  on public.requests (status, email_verification_expires_at)
  where status = 'pending_email_confirmation';

drop policy if exists public_insert_requests on public.requests;
create policy public_insert_requests
on public.requests for insert to anon, authenticated
with check (
  (user_id is null or user_id = (select auth.uid()))
  and status = 'pending_email_confirmation'
  and assigned_to is null
  and proposal = '{}'::jsonb
  and payment_proof_url is null
);

comment on column public.requests.email_verification_code_hash is
  'SHA-256 hash of the short-lived email verification code; never store the code itself.';
comment on column public.requests.email_verification_token_hash is
  'SHA-256 hash of the one-click email verification token; never store the raw token.';
