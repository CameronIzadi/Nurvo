-- Add daily macro targets + meal window targets (hidden)

ALTER TABLE user_profiles
  ADD COLUMN daily_calories INTEGER,
  ADD COLUMN daily_protein_g INTEGER,
  ADD COLUMN daily_carbs_g INTEGER,
  ADD COLUMN daily_fat_g INTEGER,
  ADD COLUMN meal_targets JSONB;
