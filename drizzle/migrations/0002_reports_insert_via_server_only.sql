DROP POLICY IF EXISTS "Citizens create own reports" ON public.reports;
REVOKE INSERT ON public.reports FROM authenticated;