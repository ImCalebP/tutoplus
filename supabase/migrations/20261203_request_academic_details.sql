-- Additive migration only: existing accounts and requests are unchanged.
-- Optional before deployment: the application falls back to the existing
-- specifications column if these columns have not been added yet.
-- New UI readers support both representations.
BEGIN;
ALTER TABLE public.inscriptions ADD COLUMN IF NOT EXISTS school_level TEXT;
ALTER TABLE public.inscriptions ADD COLUMN IF NOT EXISTS subjects TEXT;
COMMENT ON COLUMN public.inscriptions.school_level IS 'Niveau scolaire déclaré dans la demande; NULL pour les anciennes demandes.';
COMMENT ON COLUMN public.inscriptions.subjects IS 'Matières et notions pour lesquelles un accompagnement est demandé.';
COMMIT;
