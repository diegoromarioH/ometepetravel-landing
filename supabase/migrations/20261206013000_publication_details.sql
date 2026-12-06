-- Optional details supplied by an operator. Existing listings remain editable.
ALTER TABLE public.boat_routes ADD COLUMN IF NOT EXISTS weather_confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS weather_source text;
ALTER TABLE public.land_transport_routes ADD COLUMN IF NOT EXISTS fare_text text,
  ADD COLUMN IF NOT EXISTS reviewed_on date;
ALTER TABLE public.motorcycles ADD COLUMN IF NOT EXISTS deposit_terms text,
  ADD COLUMN IF NOT EXISTS delivery_area text;
ALTER TABLE public.experiences ADD COLUMN IF NOT EXISTS meeting_point text,
  ADD COLUMN IF NOT EXISTS price_unit text, ADD COLUMN IF NOT EXISTS operator_name text;
ALTER TABLE public.accommodations ADD COLUMN IF NOT EXISTS review_source text;
