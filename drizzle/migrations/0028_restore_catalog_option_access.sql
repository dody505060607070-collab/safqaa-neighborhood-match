GRANT SELECT ON public.request_catalog_options TO anon;
GRANT SELECT, INSERT, UPDATE ON public.request_catalog_options TO authenticated;
GRANT ALL ON public.request_catalog_options TO service_role;

DROP POLICY IF EXISTS catalog_read ON public.request_catalog_options;
CREATE POLICY catalog_read_public ON public.request_catalog_options
  FOR SELECT TO anon USING (active);
CREATE POLICY catalog_read_signed_in ON public.request_catalog_options
  FOR SELECT TO authenticated USING (active OR public.is_staff(auth.uid()));