create or replace function private.guard_host_request_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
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
