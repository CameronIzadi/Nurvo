-- Align schema with backend expectations (programs, meals, chat_history, subscriptions)

BEGIN;

-- Programs: rename diet_plan -> meal_plan and add missing columns
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'programs' AND column_name = 'diet_plan'
  ) THEN
    ALTER TABLE programs RENAME COLUMN diet_plan TO meal_plan;
  END IF;
END $$;

ALTER TABLE programs ADD COLUMN IF NOT EXISTS tips TEXT[] DEFAULT '{}';
ALTER TABLE programs ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE programs ADD COLUMN IF NOT EXISTS is_uploaded BOOLEAN DEFAULT FALSE;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'programs' AND column_name = 'source'
  ) THEN
    UPDATE programs
    SET is_uploaded = (source = 'user_uploaded')
    WHERE is_uploaded IS NULL;
  ELSE
    UPDATE programs
    SET is_uploaded = FALSE
    WHERE is_uploaded IS NULL;
  END IF;
END $$;

UPDATE programs
SET tips = '{}'::text[]
WHERE tips IS NULL;

-- Meals: rename photo_url -> image_url and add created_at
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'meals' AND column_name = 'photo_url'
  ) THEN
    ALTER TABLE meals RENAME COLUMN photo_url TO image_url;
  END IF;
END $$;

ALTER TABLE meals ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW();

UPDATE meals
SET created_at = logged_at
WHERE created_at IS NULL;

-- Chat history: rename message -> content
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'chat_history' AND column_name = 'message'
  ) THEN
    ALTER TABLE chat_history RENAME COLUMN message TO content;
  END IF;
END $$;

-- Weight reports: allow predicted_weight_kg to be nullable
ALTER TABLE weight_reports ALTER COLUMN predicted_weight_kg DROP NOT NULL;

-- Subscriptions: add status/purchased_at/expires_at and align constraints
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS status VARCHAR(50);
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS purchased_at TIMESTAMP;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscriptions' AND column_name = 'purchase_date'
  ) THEN
    UPDATE subscriptions
    SET purchased_at = COALESCE(purchased_at, purchase_date)
    WHERE purchase_date IS NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscriptions' AND column_name = 'expiration_date'
  ) THEN
    UPDATE subscriptions
    SET expires_at = COALESCE(expires_at, expiration_date)
    WHERE expiration_date IS NOT NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscriptions' AND column_name = 'is_active'
  ) THEN
    UPDATE subscriptions
    SET status = CASE
      WHEN status IS NOT NULL THEN status
      WHEN is_active IS TRUE THEN 'active'
      WHEN is_active IS FALSE THEN 'expired'
      ELSE NULL
    END;
  ELSE
    UPDATE subscriptions
    SET status = COALESCE(status, 'active')
    WHERE status IS NULL AND purchased_at IS NOT NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_status_check'
  ) THEN
    ALTER TABLE subscriptions
      ADD CONSTRAINT subscriptions_status_check
      CHECK (status IN ('active', 'canceled', 'expired', 'billing_issue', 'trial'));
  END IF;
END $$;

-- Remove duplicate subscriptions per user before adding unique constraint
DELETE FROM subscriptions s
USING (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY user_id
           ORDER BY COALESCE(purchased_at, created_at) DESC, created_at DESC, id DESC
         ) AS rn
  FROM subscriptions
) ranked
WHERE s.id = ranked.id AND ranked.rn > 1;

DROP INDEX IF EXISTS idx_subscriptions_user_active;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_user_id_key'
  ) THEN
    ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_user_id_key UNIQUE (user_id);
  END IF;
END $$;

ALTER TABLE subscriptions DROP COLUMN IF EXISTS purchase_date;
ALTER TABLE subscriptions DROP COLUMN IF EXISTS expiration_date;
ALTER TABLE subscriptions DROP COLUMN IF EXISTS is_active;

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_active
  ON subscriptions(user_id, status) WHERE status = 'active';

COMMIT;
