create or replace function private.link_request_to_guest()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  -- Do not attach a pending request to an existing Auth user before the
  -- traveler proves control of the email with the verification code/link.
  if coalesce(new.status, '') <> 'pending_email_confirmation'
     and new.user_id is null
     and new.customer_email is not null then
    select u.id into new.user_id
    from auth.users u
    where lower(u.email) = lower(new.customer_email)
    limit 1;
  end if;
  return new;
end;
$function$;
