-- Allow an assigned host to answer an accommodation request without changing
-- customer data, ownership, or final reservation states.
create or replace function private.guard_host_request_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') or private.panel_admin() then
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
$$;

revoke all on function private.guard_host_request_update() from public;
grant execute on function private.guard_host_request_update() to authenticated;

drop trigger if exists guard_host_request_update on public.requests;
create trigger guard_host_request_update
before update on public.requests
for each row execute function private.guard_host_request_update();

drop policy if exists host_update_own_requests on public.requests;
create policy host_update_own_requests
on public.requests
for update to authenticated
using (
  private.owns_target(target_type, target_id, target_slug)
)
with check (
  private.owns_target(target_type, target_id, target_slug)
);
