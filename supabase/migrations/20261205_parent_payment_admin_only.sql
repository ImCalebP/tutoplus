-- Parent payment state is managed by administrators, independently of tutor pay.
-- Existing values are preserved. Tutors can still read the state and manage sessions.
BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE FUNCTION public.guard_parent_payment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE actor_admin boolean; trusted_backend boolean;
BEGIN
  SELECT EXISTS(SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin') INTO actor_admin;
  trusted_backend := auth.uid() IS NULL AND (
    current_setting('role',true) = 'service_role'
    OR (session_user IN ('postgres','supabase_admin','supabase_auth_admin')
        AND COALESCE(current_setting('role',true),'none') NOT IN ('anon','authenticated'))
  );
  IF actor_admin OR trusted_backend THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END IF;
  IF TG_OP = 'INSERT' AND NEW.is_paid IS TRUE THEN
    RAISE EXCEPTION 'Seul un administrateur peut enregistrer le paiement du parent.';
  ELSIF TG_OP = 'UPDATE' AND NEW.is_paid IS DISTINCT FROM OLD.is_paid THEN
    RAISE EXCEPTION 'Seul un administrateur peut modifier le paiement du parent.';
  ELSIF TG_OP = 'DELETE' AND OLD.is_paid IS TRUE THEN
    RAISE EXCEPTION 'Seul un administrateur peut supprimer une séance réglée par le parent.';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$;
DROP TRIGGER IF EXISTS guard_parent_payment ON public.tutoring_sessions;
CREATE TRIGGER guard_parent_payment BEFORE INSERT OR UPDATE OR DELETE ON public.tutoring_sessions
FOR EACH ROW EXECUTE FUNCTION public.guard_parent_payment();
COMMIT;
