ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS track_profiles jsonb NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'profiles_track_profiles_is_object'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_track_profiles_is_object
      CHECK (jsonb_typeof(track_profiles) = 'object');
  END IF;
END $$;

-- Backfill existing profiles so every user's current track details are preserved before any future track switch.
UPDATE public.profiles
SET track_profiles = jsonb_build_object(
  'university',
  jsonb_build_object(
    'school', school,
    'department', department,
    'level', level
  )
)
WHERE track_profiles = '{}'::jsonb
  AND COALESCE(study_track, 'university') = 'university'
  AND NULLIF(BTRIM(school), '') IS NOT NULL;

UPDATE public.profiles
SET track_profiles = jsonb_build_object(
  'secondary',
  jsonb_build_object(
    'exams', CASE WHEN array_length(exam_targets, 1) > 0 THEN to_jsonb(exam_targets) ELSE '["JAMB UTME"]'::jsonb END,
    'stream', COALESCE(NULLIF(BTRIM(academic_stream), ''), 'Science'),
    'level', COALESCE(NULLIF(BTRIM(level), ''), 'UTME / SSCE')
  )
)
WHERE track_profiles = '{}'::jsonb
  AND study_track = 'secondary';

UPDATE public.profiles
SET track_profiles = jsonb_build_object(
  'scholarship',
  jsonb_build_object(
    'target', COALESCE(NULLIF(BTRIM(exam_targets[1]), ''), NULLIF(BTRIM(school), ''), 'MTN Foundation')
  )
)
WHERE track_profiles = '{}'::jsonb
  AND study_track = 'scholarship';
