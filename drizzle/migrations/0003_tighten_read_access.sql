DROP POLICY IF EXISTS "Signed-in users see reports" ON public.reports;
CREATE POLICY "Read own, staff, or community issues" ON public.reports FOR SELECT TO authenticated
USING (reporter_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))) OR (is_primary AND status <> 'rejected'));

DROP POLICY IF EXISTS "Signed-in users see officers" ON public.officers;
CREATE POLICY "Staff or self see officers" ON public.officers FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));

DROP POLICY IF EXISTS "Signed-in users see support" ON public.report_supports;
CREATE POLICY "Own or staff see support" ON public.report_supports FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));

DROP POLICY IF EXISTS "Signed-in users read feedback" ON public.feedback;
CREATE POLICY "Own or staff read feedback" ON public.feedback FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));

DROP POLICY IF EXISTS "Signed-in users see clusters" ON public.issue_clusters;
CREATE POLICY "Staff see clusters" ON public.issue_clusters FOR SELECT TO authenticated
USING ((select public.is_staff((select auth.uid()))));

DROP POLICY IF EXISTS "Signed-in users read history" ON public.status_history;
CREATE POLICY "Read history of visible issues" ON public.status_history FOR SELECT TO authenticated
USING (report_id IN (SELECT r.id FROM public.reports r));

DROP POLICY IF EXISTS "Signed-in users see evidence" ON public.verification_evidence;
CREATE POLICY "Read evidence of visible issues" ON public.verification_evidence FOR SELECT TO authenticated
USING (report_id IN (SELECT r.id FROM public.reports r));

DROP POLICY IF EXISTS "Signed-in users read report media" ON storage.objects;
CREATE POLICY "Read own or visible report media" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'report-media' AND (
  (storage.foldername(name))[1] = (select auth.uid())::text
  OR (select public.is_staff((select auth.uid())))
  OR EXISTS (SELECT 1 FROM public.reports r WHERE r.image_url = storage.objects.name)
  OR EXISTS (SELECT 1 FROM public.verification_evidence e WHERE e.image_url = storage.objects.name)
));