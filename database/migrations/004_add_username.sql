-- Add username to users

BEGIN;

ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(20);

-- Ensure lowercase uniqueness for non-null usernames
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username
  ON users (username)
  WHERE username IS NOT NULL;

COMMIT;
