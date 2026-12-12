DROP POLICY IF EXISTS "Anyone reads settings" ON public.site_settings;
CREATE POLICY "Anyone reads store settings" ON public.site_settings FOR SELECT TO anon, authenticated USING (id = 1);