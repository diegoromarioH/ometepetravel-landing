DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='site_settings' AND column_name='site_name') THEN
    UPDATE public.site_settings SET
      site_name = replace(replace(site_name, 'Reserva Ometepe', 'Ometepe Travel'), 'reservaometepe.com', 'ometepetravel.com'),
      public_url = replace(replace(public_url, 'Reserva Ometepe', 'Ometepe Travel'), 'reservaometepe.com', 'ometepetravel.com'),
      support_email = replace(replace(support_email, 'Reserva Ometepe', 'Ometepe Travel'), 'reservaometepe.com', 'ometepetravel.com'),
      alliances_email = replace(replace(alliances_email, 'Reserva Ometepe', 'Ometepe Travel'), 'reservaometepe.com', 'ometepetravel.com'),
      seo_title = replace(replace(seo_title, 'Reserva Ometepe', 'Ometepe Travel'), 'reservaometepe.com', 'ometepetravel.com'),
      seo_description = replace(replace(seo_description, 'Reserva Ometepe', 'Ometepe Travel'), 'reservaometepe.com', 'ometepetravel.com')
    WHERE id='main' AND concat_ws(' ', site_name, public_url, support_email, alliances_email, seo_title, seo_description) ~ '(Reserva Ometepe|reservaometepe[.]com)';
  ELSE
-- Actualizar la marca en los valores editables que todavía usan el nombre anterior.
UPDATE public.site_settings
SET value = to_jsonb(replace(replace(value #>> '{}', 'Reserva Ometepe', 'Ometepe Travel'),
                             'reservaometepe.com', 'ometepetravel.com')),
    updated_at = now()
WHERE key IN ('site_name', 'public_site_url', 'support_email', 'alliances_email', 'default_seo_title', 'default_seo_description')
  AND jsonb_typeof(value) = 'string'
  AND (value #>> '{}') ~ '(Reserva Ometepe|reservaometepe\.com)';

  END IF;
END $$;

UPDATE public.benefits
SET description = replace(description, 'Reserva Ometepe', 'Ometepe Travel'),
    updated_at = now()
WHERE description LIKE '%Reserva Ometepe%';
