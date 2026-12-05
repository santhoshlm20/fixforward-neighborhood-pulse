DROP POLICY IF EXISTS "Read own or visible report media" ON storage.objects;
CREATE POLICY "Read own or visible report media" ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'report-media' AND (
    (storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR (SELECT public.is_staff((SELECT auth.uid())))
    OR EXISTS (SELECT 1 FROM public.reports r WHERE r.image_url = objects.name AND r.reporter_id = (SELECT auth.uid()))
    OR EXISTS (SELECT 1 FROM public.verification_evidence e JOIN public.reports r ON r.id = e.report_id
               WHERE e.image_url = objects.name AND r.reporter_id = (SELECT auth.uid()))
  )
);