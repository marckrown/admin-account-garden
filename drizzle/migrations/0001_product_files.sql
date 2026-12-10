ALTER TABLE public.products ADD COLUMN file_path text NOT NULL DEFAULT '';
CREATE POLICY "Admins manage product files" ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'product-files' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'product-files' AND public.has_role(auth.uid(), 'admin'));