DROP POLICY IF EXISTS "Report media is readable" ON storage.objects;
CREATE POLICY "Signed-in users read report media" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'report-media');