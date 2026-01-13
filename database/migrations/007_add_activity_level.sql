-- Add activity_level column for accurate TDEE calculation

BEGIN;

-- Add activity_level column with default 'moderate' for existing users
ALTER TABLE user_profiles
ADD COLUMN IF NOT EXISTS activity_level VARCHAR(20) DEFAULT 'moderate';

-- Add CHECK constraint for allowed values
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'user_profiles_activity_level_check'
  ) THEN
    ALTER TABLE user_profiles
    ADD CONSTRAINT user_profiles_activity_level_check
    CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'very_active', 'extra_active'));
  END IF;
END $$;

COMMIT;
