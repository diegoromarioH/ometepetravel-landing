-- Actualizar la marca en los valores editables que todavía usan el nombre anterior.
UPDATE public.site_settings
SET value = to_jsonb(replace(replace(value #>> '{}', 'Reserva Ometepe', 'Ometepe Travel'),
                             'reservaometepe.com', 'ometepetravel.com')),
    updated_at = now()
WHERE key IN ('site_name', 'public_site_url', 'support_email', 'alliances_email', 'default_seo_title', 'default_seo_description')
  AND jsonb_typeof(value) = 'string'
  AND (value #>> '{}') ~ '(Reserva Ometepe|reservaometepe\.com)';

UPDATE public.benefits
SET description = replace(description, 'Reserva Ometepe', 'Ometepe Travel'),
    updated_at = now()
WHERE description LIKE '%Reserva Ometepe%';
