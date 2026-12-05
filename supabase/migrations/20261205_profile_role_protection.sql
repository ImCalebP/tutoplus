-- Required before payroll activation: roles must not be writable by ordinary users.
-- Preserve existing profile reads and signup/admin workflows without enabling the
-- deployment's older recursive SELECT policies.
BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE OR REPLACE FUNCTION public.guard_profile_identity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE actor_admin boolean; trusted_backend boolean;
BEGIN
  trusted_backend := auth.uid() IS NULL AND (
    current_setting('role',true) = 'service_role'
    OR (session_user IN ('postgres','supabase_admin','supabase_auth_admin')
        AND COALESCE(current_setting('role',true),'none') NOT IN ('anon','authenticated'))
  );
  IF trusted_backend THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END IF;
  SELECT EXISTS(SELECT 1 FROM public.profiles WHERE id=auth.uid() AND role='admin') INTO actor_admin;
  IF actor_admin THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Seul un administrateur peut supprimer un profil.';
  ELSIF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NULL OR NEW.id IS DISTINCT FROM auth.uid() OR NEW.role IS DISTINCT FROM 'user' THEN
      RAISE EXCEPTION 'Création de profil non autorisée.';
    END IF;
  ELSE
    IF auth.uid() IS NULL OR OLD.id IS DISTINCT FROM auth.uid()
       OR NEW.id IS DISTINCT FROM OLD.id OR NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Seul un administrateur peut modifier l’identité ou le rôle d’un profil.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS guard_profile_identity ON public.profiles;
CREATE TRIGGER guard_profile_identity BEFORE INSERT OR UPDATE OR DELETE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_identity();
REVOKE TRUNCATE, TRIGGER, REFERENCES ON public.profiles FROM anon, authenticated;
COMMIT;
