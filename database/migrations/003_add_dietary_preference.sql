-- Add dietary preference to user_profiles

BEGIN;

ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS dietary_preference VARCHAR(20) DEFAULT 'none';

UPDATE user_profiles
SET dietary_preference = 'none'
WHERE dietary_preference IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'user_profiles_dietary_preference_check'
  ) THEN
    ALTER TABLE user_profiles
      ADD CONSTRAINT user_profiles_dietary_preference_check
      CHECK (dietary_preference IN ('none', 'vegetarian', 'vegan'));
  END IF;
END $$;

COMMIT;
