create or replace function private.guard_host_request_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  verification_fields text[] := array[
    'email_verification_code_hash',
    'email_verification_token_hash',
    'email_verification_expires_at',
    'email_verification_attempts',
    'email_verification_sent_at',
    'email_verification_resend_count',
    'email_verified_at',
    'updated_at'
  ];
begin
  if (to_jsonb(new) - verification_fields)
     is not distinct from (to_jsonb(old) - verification_fields) then
    return new;
  end if;

  if old.status = 'pending_email_confirmation'
     and new.status = 'received'
     and new.email_verified_at is not null
     and (to_jsonb(new) - verification_fields - array['status'])
         is not distinct from (to_jsonb(old) - verification_fields - array['status']) then
    return new;
  end if;

  if coalesce(current_setting('request.jwt.claim.role', true), '') in ('service_role', 'supabase_admin')
     or private.panel_admin() then
    return new;
  end if;

  if not private.owns_target(old.target_type, old.target_id, old.target_slug) then
    raise exception 'No tienes acceso a esta solicitud.' using errcode = '42501';
  end if;

  if old.status in ('confirmed', 'completed', 'cancelled') then
    raise exception 'Esta solicitud ya no admite respuesta del anfitrión.' using errcode = '42501';
  end if;

  if new.status not in ('received', 'reviewing', 'available', 'not_available', 'proposal_sent') then
    raise exception 'El anfitrión solo puede responder disponibilidad o propuesta.' using errcode = '42501';
  end if;

  if (to_jsonb(new) - array['proposal', 'status', 'notes', 'updated_at'])
     is distinct from (to_jsonb(old) - array['proposal', 'status', 'notes', 'updated_at']) then
    raise exception 'Solo se puede modificar la respuesta de disponibilidad.' using errcode = '42501';
  end if;

  return new;
end;
$function$;
