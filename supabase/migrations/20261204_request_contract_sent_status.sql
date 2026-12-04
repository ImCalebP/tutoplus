-- Add a request state without changing existing rows or permissions.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE public.inscriptions
  DROP CONSTRAINT IF EXISTS inscriptions_status_check;
ALTER TABLE public.inscriptions
  ADD CONSTRAINT inscriptions_status_check
  CHECK (status IN ('en_attente', 'contrat_envoye', 'approuve', 'refuse'));
COMMIT;
