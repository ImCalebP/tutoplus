-- Tutor remuneration is separate from the existing parent payment flag is_paid.
-- Apply once in Supabase SQL Editor before using the payroll dashboard.
BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE public.tutoring_sessions
  ADD COLUMN IF NOT EXISTS session_mode text CHECK (session_mode IN ('online', 'in_person')),
  ADD COLUMN IF NOT EXISTS completed_at timestamptz;

CREATE TABLE IF NOT EXISTS public.tutor_payments (
  session_id uuid PRIMARY KEY REFERENCES public.tutoring_sessions(id) ON DELETE RESTRICT,
  tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  paid_at timestamptz NOT NULL DEFAULT now(),
  paid_cents integer NOT NULL CHECK (paid_cents > 0),
  paid_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT
);
ALTER TABLE public.tutor_payments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tutor_payments FROM anon, authenticated;
GRANT SELECT ON public.tutor_payments TO authenticated;
DROP POLICY IF EXISTS "Read own tutor payments" ON public.tutor_payments;
CREATE POLICY "Read own tutor payments" ON public.tutor_payments FOR SELECT TO authenticated
USING (tutor_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Do not guess a delivery mode or assume that an invoice proves completion.
UPDATE public.tutoring_sessions SET completed_at = COALESCE(updated_at, created_at, now())
WHERE status = 'completed' AND completed_at IS NULL;

CREATE OR REPLACE FUNCTION public.guard_tutor_payroll()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor_admin boolean;
  actor_tutor boolean;
  settled boolean;
BEGIN
  SELECT COALESCE(role = 'admin', false), COALESCE(role = 'tutor', false)
    INTO actor_admin, actor_tutor FROM public.profiles WHERE id = auth.uid();

  SELECT EXISTS (SELECT 1 FROM public.tutor_payments WHERE session_id = OLD.id) INTO settled;

  IF TG_OP = 'DELETE' THEN
    IF settled THEN
      RAISE EXCEPTION 'Une séance réglée au tuteur doit être conservée dans l’historique.';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.session_mode IS NULL THEN RAISE EXCEPTION 'Choisissez le format de la séance.'; END IF;
  ELSIF settled AND (
      ROW(NEW.tutor_id,NEW.student_id,NEW.session_date,NEW.start_time,NEW.end_time,NEW.session_mode,NEW.completed_at)
      IS DISTINCT FROM
      ROW(OLD.tutor_id,OLD.student_id,OLD.session_date,OLD.start_time,OLD.end_time,OLD.session_mode,OLD.completed_at)
      OR NEW.status IN ('scheduled','cancelled') OR NEW.status IS NULL
    ) THEN RAISE EXCEPTION 'Le montant et les informations d’une séance réglée sont verrouillés.';
  END IF;

  -- Preserve old rows until their format/times are explicitly corrected.
  IF TG_OP = 'INSERT' OR NEW.session_mode IS DISTINCT FROM OLD.session_mode
     OR NEW.start_time IS DISTINCT FROM OLD.start_time OR NEW.end_time IS DISTINCT FROM OLD.end_time THEN
    IF NEW.session_mode IS NULL OR NEW.end_time <= NEW.start_time
       OR extract(second FROM NEW.start_time) <> 0 OR extract(second FROM NEW.end_time) <> 0 THEN
      RAISE EXCEPTION 'Indiquez un format et des heures valides (fin après le début, à la minute).';
    END IF;
  END IF;

  IF NEW.status IN ('scheduled','cancelled') THEN NEW.completed_at := NULL;
  ELSIF (NEW.status = 'completed' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'completed'))
        OR (NEW.completed_at IS NOT NULL AND (TG_OP = 'INSERT' OR OLD.completed_at IS NULL)) THEN
    IF NOT (COALESCE(actor_admin,false) OR (COALESCE(actor_tutor,false) AND NEW.tutor_id = auth.uid())) THEN
      RAISE EXCEPTION 'Vous ne pouvez pas confirmer cette séance.';
    END IF;
    IF NEW.session_mode IS NULL OR NEW.end_time <= NEW.start_time THEN
      RAISE EXCEPTION 'Précisez le format et la durée avant de compléter la séance.';
    END IF;
    IF (NEW.session_date + NEW.end_time) AT TIME ZONE 'America/Toronto' > now() THEN
      RAISE EXCEPTION 'La séance doit être terminée avant de la marquer complétée.';
    END IF;
    NEW.completed_at := COALESCE(OLD.completed_at, now());
  END IF;

  IF NEW.completed_at IS NOT NULL AND (
       (NEW.session_date + NEW.end_time) AT TIME ZONE 'America/Toronto' > now()
       OR NEW.status IS NULL) THEN
    RAISE EXCEPTION 'Une séance future ne peut pas être déclarée complétée.';
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_tutor_payroll ON public.tutoring_sessions;
CREATE TRIGGER guard_tutor_payroll BEFORE INSERT OR UPDATE OR DELETE ON public.tutoring_sessions
FOR EACH ROW EXECUTE FUNCTION public.guard_tutor_payroll();

-- A tutor cannot create sessions for an unassigned student or transfer a session.
DROP POLICY IF EXISTS "Tutors manage own sessions" ON public.tutoring_sessions;
CREATE POLICY "Tutors manage own sessions" ON public.tutoring_sessions FOR ALL TO authenticated
USING (tutor_id = auth.uid() AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'tutor'))
WITH CHECK (tutor_id = auth.uid() AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'tutor')
  AND EXISTS (SELECT 1 FROM public.tutor_assignments WHERE tutor_id = auth.uid() AND student_id = tutoring_sessions.student_id));

-- Lock the row, verify the reviewed amount/version, and record a single settlement.
CREATE OR REPLACE FUNCTION public.mark_tutor_session_paid(p_session_id uuid, p_expected_cents integer, p_expected_updated_at timestamptz)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE s public.tutoring_sessions; payment public.tutor_payments; amount integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin') THEN
    RAISE EXCEPTION 'Accès réservé aux administrateurs.';
  END IF;
  SELECT * INTO s FROM public.tutoring_sessions WHERE id = p_session_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Séance introuvable.'; END IF;
  IF EXISTS (SELECT 1 FROM public.tutor_payments WHERE session_id = s.id) THEN RAISE EXCEPTION 'Cette séance est déjà réglée au tuteur.'; END IF;
  IF s.updated_at IS DISTINCT FROM p_expected_updated_at THEN
    RAISE EXCEPTION 'La séance a été modifiée. Actualisez avant de confirmer le règlement.';
  END IF;
  IF s.completed_at IS NULL OR s.status NOT IN ('completed','facture_envoyee','recu_envoye')
     OR s.session_mode IS NULL OR s.end_time <= s.start_time
     OR extract(second FROM s.start_time) <> 0 OR extract(second FROM s.end_time) <> 0
     OR (s.session_date + s.end_time) AT TIME ZONE 'America/Toronto' > now() THEN
    RAISE EXCEPTION 'Cette séance n’est pas admissible à la paie.';
  END IF;
  amount := round(extract(epoch FROM (s.end_time - s.start_time)) / 60 * CASE s.session_mode WHEN 'online' THEN 2500 ELSE 3000 END / 60.0);
  IF amount IS DISTINCT FROM p_expected_cents THEN RAISE EXCEPTION 'Le montant a changé. Actualisez les séances.'; END IF;
  INSERT INTO public.tutor_payments(session_id,tutor_id,paid_cents,paid_by)
    VALUES(s.id,s.tutor_id,amount,auth.uid()) RETURNING * INTO payment;
  RETURN to_jsonb(s) || jsonb_build_object('tutor_paid_at',payment.paid_at,'tutor_paid_cents',payment.paid_cents,'tutor_paid_by',payment.paid_by);
END;
$$;
REVOKE ALL ON FUNCTION public.mark_tutor_session_paid(uuid,integer,timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_tutor_session_paid(uuid,integer,timestamptz) TO authenticated;

CREATE INDEX IF NOT EXISTS tutor_payments_tutor_idx ON public.tutor_payments(tutor_id,paid_at);
COMMIT;

