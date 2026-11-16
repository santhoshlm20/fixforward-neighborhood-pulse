
-- ===== Enums =====
CREATE TYPE public.app_role AS ENUM ('citizen','officer','admin');
CREATE TYPE public.issue_category AS ENUM ('pothole','damaged_road','streetlight','garbage','water_leakage','drainage','public_property','other');
CREATE TYPE public.severity_level AS ENUM ('low','medium','high','critical');
CREATE TYPE public.report_status AS ENUM ('submitted','ai_analyzed','assigned','in_progress','resolution_submitted','verified','resolved','reopened','rejected');

-- ===== Profiles =====
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text,
  phone text,
  ward text,
  preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en','ta')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ===== Roles =====
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','officer'))
$$;

CREATE POLICY "Users read own roles" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "Read own profile or staff reads all" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "Insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, preferred_language)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email,'@',1), ''), NEW.email,
          CASE WHEN NEW.raw_user_meta_data->>'preferred_language' = 'ta' THEN 'ta' ELSE 'en' END)
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'citizen') ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ===== Departments =====
CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  name_ta text,
  description text,
  categories public.issue_category[] NOT NULL DEFAULT '{}',
  sla_hours integer NOT NULL DEFAULT 72 CHECK (sla_hours > 0 AND sla_hours <= 2160),
  color text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.departments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Departments are public" ON public.departments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins insert departments" ON public.departments FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update departments" ON public.departments FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete departments" ON public.departments FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- ===== Officers =====
CREATE TABLE public.officers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE,
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 120),
  designation text NOT NULL DEFAULT 'Field Officer',
  phone text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.officers TO authenticated;
GRANT ALL ON public.officers TO service_role;
ALTER TABLE public.officers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users see officers" ON public.officers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins insert officers" ON public.officers FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins update officers" ON public.officers FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins delete officers" ON public.officers FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.officer_department(_user_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT department_id FROM public.officers WHERE user_id = _user_id AND active LIMIT 1
$$;

-- ===== Issue clusters =====
CREATE TABLE public.issue_clusters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category public.issue_category NOT NULL,
  area_name text,
  center_lat double precision NOT NULL,
  center_lng double precision NOT NULL,
  report_count integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.issue_clusters TO authenticated;
GRANT ALL ON public.issue_clusters TO service_role;
ALTER TABLE public.issue_clusters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users see clusters" ON public.issue_clusters FOR SELECT TO authenticated USING (true);

-- ===== Reports =====
CREATE SEQUENCE public.report_ref_seq START 1001;
CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code text NOT NULL UNIQUE DEFAULT ('FF-' || nextval('public.report_ref_seq')::text),
  reporter_id uuid,
  title text NOT NULL CHECK (char_length(title) BETWEEN 4 AND 140),
  description text NOT NULL CHECK (char_length(description) BETWEEN 10 AND 2000),
  category public.issue_category NOT NULL,
  image_url text,
  lat double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  area_name text,
  observed_at timestamptz NOT NULL DEFAULT now(),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
  language text NOT NULL DEFAULT 'en',
  -- AI analysis
  ai_mode text NOT NULL DEFAULT 'demo' CHECK (ai_mode IN ('ai','demo')),
  ai_model text,
  ai_category public.issue_category,
  ai_severity public.severity_level NOT NULL DEFAULT 'medium',
  ai_confidence numeric,
  ai_explanation text,
  ai_next_actions text[] NOT NULL DEFAULT '{}',
  impact_level text NOT NULL DEFAULT 'moderate',
  impact_estimate text,
  -- Priority
  priority_score integer NOT NULL DEFAULT 0 CHECK (priority_score BETWEEN 0 AND 100),
  priority_reason text,
  priority_factors jsonb NOT NULL DEFAULT '{}'::jsonb,
  priority_override integer CHECK (priority_override IS NULL OR priority_override BETWEEN 0 AND 100),
  priority_override_reason text,
  effective_priority integer GENERATED ALWAYS AS (COALESCE(priority_override, priority_score)) STORED,
  -- Routing
  recommended_department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  officer_id uuid REFERENCES public.officers(id) ON DELETE SET NULL,
  -- Duplicates
  cluster_id uuid REFERENCES public.issue_clusters(id) ON DELETE SET NULL,
  is_primary boolean NOT NULL DEFAULT true,
  duplicate_of uuid REFERENCES public.reports(id) ON DELETE SET NULL,
  duplicate_reason text,
  support_count integer NOT NULL DEFAULT 0,
  -- Workflow
  status public.report_status NOT NULL DEFAULT 'submitted',
  status_reason text,
  is_demo boolean NOT NULL DEFAULT false,
  analyzed_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reports_status_idx ON public.reports(status);
CREATE INDEX reports_reporter_idx ON public.reports(reporter_id);
CREATE INDEX reports_department_idx ON public.reports(department_id);
CREATE INDEX reports_cluster_idx ON public.reports(cluster_id);
CREATE INDEX reports_duplicate_idx ON public.reports(duplicate_of);
GRANT SELECT, INSERT, UPDATE ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users see reports" ON public.reports FOR SELECT TO authenticated USING (true);
CREATE POLICY "Citizens create own reports" ON public.reports FOR INSERT TO authenticated WITH CHECK (reporter_id = auth.uid());
CREATE POLICY "Staff update reports" ON public.reports FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR (public.has_role(auth.uid(),'officer') AND department_id = public.officer_department(auth.uid())))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR (public.has_role(auth.uid(),'officer') AND department_id = public.officer_department(auth.uid())));

-- ===== Assignments =====
CREATE TABLE public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  officer_id uuid REFERENCES public.officers(id) ON DELETE SET NULL,
  assigned_by uuid,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.assignments TO authenticated;
GRANT ALL ON public.assignments TO service_role;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read assignments" ON public.assignments FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Admins create assignments" ON public.assignments FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin') AND assigned_by = auth.uid());

-- ===== Status history =====
CREATE TABLE public.status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'status' CHECK (kind IN ('status','priority','assignment')),
  from_status public.report_status,
  to_status public.report_status,
  note text,
  actor_id uuid,
  actor_label text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX status_history_report_idx ON public.status_history(report_id);
GRANT SELECT ON public.status_history TO authenticated;
GRANT ALL ON public.status_history TO service_role;
ALTER TABLE public.status_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read history" ON public.status_history FOR SELECT TO authenticated USING (true);

-- ===== Internal notes (staff only) =====
CREATE TABLE public.internal_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  author_id uuid NOT NULL,
  author_name text,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.internal_notes TO authenticated;
GRANT ALL ON public.internal_notes TO service_role;
ALTER TABLE public.internal_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff read notes" ON public.internal_notes FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Staff add notes" ON public.internal_notes FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()) AND author_id = auth.uid());

-- ===== Notifications =====
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  report_id uuid REFERENCES public.reports(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON public.notifications(user_id, created_at DESC);
GRANT SELECT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own notifications" ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Update own notifications" ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Delete own notifications" ON public.notifications FOR DELETE TO authenticated USING (user_id = auth.uid());

-- ===== Feedback =====
CREATE TABLE public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  user_id uuid,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  issue_fixed boolean NOT NULL,
  comment text CHECK (comment IS NULL OR char_length(comment) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (report_id, user_id)
);
GRANT SELECT, INSERT ON public.feedback TO authenticated;
GRANT ALL ON public.feedback TO service_role;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read feedback" ON public.feedback FOR SELECT TO authenticated USING (true);
CREATE POLICY "Reporters give feedback" ON public.feedback FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.reports r WHERE r.id = report_id AND r.reporter_id = auth.uid() AND r.status IN ('verified','resolved')
  )
);

-- ===== Verification evidence =====
CREATE TABLE public.verification_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  uploaded_by uuid,
  uploader_name text,
  image_url text NOT NULL,
  note text CHECK (note IS NULL OR char_length(note) <= 1000),
  review_status text NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','approved','more_evidence_requested')),
  reviewer_id uuid,
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.verification_evidence TO authenticated;
GRANT ALL ON public.verification_evidence TO service_role;
ALTER TABLE public.verification_evidence ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users see evidence" ON public.verification_evidence FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff upload evidence" ON public.verification_evidence FOR INSERT TO authenticated WITH CHECK (
  uploaded_by = auth.uid() AND (
    public.has_role(auth.uid(),'admin') OR EXISTS (
      SELECT 1 FROM public.reports r WHERE r.id = report_id AND r.department_id = public.officer_department(auth.uid())
    )
  )
);
CREATE POLICY "Admins review evidence" ON public.verification_evidence FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ===== Community support =====
CREATE TABLE public.report_supports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES public.reports(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (report_id, user_id)
);
GRANT SELECT, INSERT ON public.report_supports TO authenticated;
GRANT ALL ON public.report_supports TO service_role;
ALTER TABLE public.report_supports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users see support" ON public.report_supports FOR SELECT TO authenticated USING (true);
CREATE POLICY "Citizens add own support" ON public.report_supports FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- ===== Workflow triggers =====
CREATE OR REPLACE FUNCTION public.status_label(_s public.report_status)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE _s
    WHEN 'submitted' THEN 'Submitted' WHEN 'ai_analyzed' THEN 'AI Analyzed' WHEN 'assigned' THEN 'Assigned'
    WHEN 'in_progress' THEN 'In Progress' WHEN 'resolution_submitted' THEN 'Resolution Submitted'
    WHEN 'verified' THEN 'Verified' WHEN 'resolved' THEN 'Resolved' WHEN 'reopened' THEN 'Reopened'
    WHEN 'rejected' THEN 'Rejected' END
$$;

CREATE OR REPLACE FUNCTION public.reports_before_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _bypass boolean := COALESCE(current_setting('app.bypass_workflow', true), '') = 'on' OR pg_trigger_depth() > 1;
BEGIN
  NEW.updated_at := now();
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status IN ('rejected','reopened') AND COALESCE(btrim(NEW.status_reason),'') = '' THEN
      RAISE EXCEPTION 'An explanation is required when an issue is % ', public.status_label(NEW.status);
    END IF;
    IF NOT _bypass AND _uid IS NOT NULL AND NOT public.has_role(_uid,'admin') THEN
      IF public.has_role(_uid,'officer') THEN
        IF NOT (NEW.status IN ('in_progress','resolution_submitted') AND OLD.status IN ('assigned','in_progress','reopened')) THEN
          RAISE EXCEPTION 'Officers can only move assigned issues to In Progress or Resolution Submitted';
        END IF;
      ELSE
        RAISE EXCEPTION 'Not allowed to change issue status';
      END IF;
    END IF;
    IF NEW.status = 'resolved' THEN NEW.resolved_at := now(); END IF;
    IF NEW.status = 'reopened' THEN NEW.resolved_at := NULL; END IF;
  END IF;
  IF NOT _bypass AND _uid IS NOT NULL AND NOT public.has_role(_uid,'admin') AND public.has_role(_uid,'officer') THEN
    IF NEW.department_id IS DISTINCT FROM OLD.department_id
       OR NEW.priority_override IS DISTINCT FROM OLD.priority_override
       OR NEW.priority_score IS DISTINCT FROM OLD.priority_score THEN
      RAISE EXCEPTION 'Only administrators can change department or priority';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER reports_before_update BEFORE UPDATE ON public.reports FOR EACH ROW EXECUTE FUNCTION public.reports_before_update();

CREATE OR REPLACE FUNCTION public.reports_after_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_demo THEN RETURN NEW; END IF;
  INSERT INTO public.status_history (report_id, kind, from_status, to_status, note, actor_id, actor_label, created_at)
  VALUES (NEW.id, 'status', NULL, 'submitted', 'Report received from citizen', NEW.reporter_id, 'Citizen', NEW.created_at);
  IF NEW.status <> 'submitted' THEN
    INSERT INTO public.status_history (report_id, kind, from_status, to_status, note, actor_label, created_at)
    VALUES (NEW.id, 'status', 'submitted', NEW.status,
      CASE WHEN NEW.ai_mode = 'ai' THEN 'Analyzed by AI model' ELSE 'Analyzed in demo mode (rule-based sample logic, not a real AI model)' END
      || CASE WHEN NEW.duplicate_of IS NOT NULL THEN '. Linked to an existing issue as a duplicate.' ELSE '' END,
      'FixForward engine', NEW.created_at + interval '1 second');
  END IF;
  IF NEW.reporter_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, report_id, type, title, body)
    VALUES (NEW.reporter_id, NEW.id, 'submitted', 'Report ' || NEW.reference_code || ' submitted',
      'Your report "' || NEW.title || '" was received and analyzed. Priority score: ' || NEW.effective_priority || '/100.');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER reports_after_insert AFTER INSERT ON public.reports FOR EACH ROW EXECUTE FUNCTION public.reports_after_insert();

CREATE OR REPLACE FUNCTION public.reports_after_update()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _label text;
  _officer_user uuid;
BEGIN
  _label := CASE WHEN _uid IS NULL THEN 'System'
                 WHEN public.has_role(_uid,'admin') THEN 'Authority admin'
                 WHEN public.has_role(_uid,'officer') THEN 'Department officer'
                 ELSE 'Citizen' END;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.status_history (report_id, kind, from_status, to_status, note, actor_id, actor_label)
    VALUES (NEW.id, 'status', OLD.status, NEW.status, NEW.status_reason, _uid, _label);
    IF NEW.reporter_id IS NOT NULL AND NEW.reporter_id IS DISTINCT FROM _uid THEN
      INSERT INTO public.notifications (user_id, report_id, type, title, body)
      VALUES (NEW.reporter_id, NEW.id, NEW.status::text,
        NEW.reference_code || ' is now ' || public.status_label(NEW.status),
        COALESCE(NULLIF(btrim(NEW.status_reason),''), 'Status updated for "' || NEW.title || '".'));
    END IF;
  END IF;

  IF NEW.priority_override IS DISTINCT FROM OLD.priority_override THEN
    INSERT INTO public.status_history (report_id, kind, note, actor_id, actor_label)
    VALUES (NEW.id, 'priority',
      'Priority adjusted from ' || COALESCE(OLD.priority_override, OLD.priority_score) || ' to ' || NEW.effective_priority
      || COALESCE(': ' || NEW.priority_override_reason, ''), _uid, _label);
  END IF;

  IF NEW.officer_id IS DISTINCT FROM OLD.officer_id AND NEW.officer_id IS NOT NULL AND NEW.is_primary THEN
    SELECT user_id INTO _officer_user FROM public.officers WHERE id = NEW.officer_id;
    IF _officer_user IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, report_id, type, title, body)
      VALUES (_officer_user, NEW.id, 'assigned_to_you', NEW.reference_code || ' assigned to you', NEW.title);
    END IF;
  END IF;

  -- Keep duplicate reports in the same cluster in sync with the primary issue
  IF NEW.is_primary AND (NEW.status IS DISTINCT FROM OLD.status OR NEW.department_id IS DISTINCT FROM OLD.department_id OR NEW.officer_id IS DISTINCT FROM OLD.officer_id) THEN
    UPDATE public.reports
       SET status = NEW.status, status_reason = NEW.status_reason, department_id = NEW.department_id, officer_id = NEW.officer_id
     WHERE duplicate_of = NEW.id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER reports_after_update AFTER UPDATE ON public.reports FOR EACH ROW EXECUTE FUNCTION public.reports_after_update();

CREATE OR REPLACE FUNCTION public.report_supports_after_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM set_config('app.bypass_workflow','on', true);
  UPDATE public.reports SET support_count = support_count + 1 WHERE id = NEW.report_id;
  PERFORM set_config('app.bypass_workflow','off', true);
  RETURN NEW;
END $$;
CREATE TRIGGER report_supports_after_insert AFTER INSERT ON public.report_supports FOR EACH ROW EXECUTE FUNCTION public.report_supports_after_insert();

-- Citizen says the fix did not work: reopen the whole issue with a reason
CREATE OR REPLACE FUNCTION public.citizen_reopen_report(_report_id uuid, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _r public.reports;
  _target uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF COALESCE(btrim(_reason),'') = '' OR char_length(_reason) > 500 THEN RAISE EXCEPTION 'Please give a short reason (up to 500 characters)'; END IF;
  SELECT * INTO _r FROM public.reports WHERE id = _report_id;
  IF NOT FOUND OR _r.reporter_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'You can only reopen your own report'; END IF;
  IF _r.status NOT IN ('verified','resolved') THEN RAISE EXCEPTION 'Only verified or resolved issues can be reopened'; END IF;
  _target := COALESCE(_r.duplicate_of, _r.id);
  PERFORM set_config('app.bypass_workflow','on', true);
  UPDATE public.reports SET status = 'reopened', status_reason = 'Reopened by citizen: ' || _reason WHERE id = _target;
  PERFORM set_config('app.bypass_workflow','off', true);
END $$;
REVOKE ALL ON FUNCTION public.citizen_reopen_report(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.citizen_reopen_report(uuid, text) TO authenticated;

-- ===== Public anonymised data for the transparency portal =====
CREATE OR REPLACE FUNCTION public.get_public_issue_feed()
RETURNS TABLE (
  id uuid, category public.issue_category, severity public.severity_level, status public.report_status,
  priority integer, area_name text, lat double precision, lng double precision,
  department_id uuid, support_count integer, is_primary boolean, created_at timestamptz, resolved_at timestamptz
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT r.id, COALESCE(r.ai_category, r.category), r.ai_severity, r.status, r.effective_priority, r.area_name,
         round(r.lat::numeric, 3)::double precision, round(r.lng::numeric, 3)::double precision,
         r.department_id, r.support_count, r.is_primary, r.created_at, r.resolved_at
  FROM public.reports r
$$;
GRANT EXECUTE ON FUNCTION public.get_public_issue_feed() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_public_feedback_summary()
RETURNS TABLE (department_id uuid, ratings integer, avg_rating numeric, fixed_pct numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT r.department_id, count(f.id)::int, round(avg(f.rating)::numeric, 2),
         round(100.0 * avg(CASE WHEN f.issue_fixed THEN 1 ELSE 0 END)::numeric, 1)
  FROM public.feedback f JOIN public.reports r ON r.id = f.report_id
  WHERE r.department_id IS NOT NULL
  GROUP BY r.department_id
$$;
GRANT EXECUTE ON FUNCTION public.get_public_feedback_summary() TO anon, authenticated;

-- ===== Storage policies for the report media bucket =====
CREATE POLICY "Users upload report media to own folder" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'report-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Report media is readable" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'report-media');
