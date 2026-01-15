-- Add social authentication support
-- Allows users to sign in with Google or Apple

-- Make password_hash nullable for OAuth users
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;

-- Add auth provider tracking columns
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(20) DEFAULT 'email'
    CHECK (auth_provider IN ('email', 'google', 'apple'));

ALTER TABLE users ADD COLUMN IF NOT EXISTS provider_user_id VARCHAR(255);

-- Add index for provider lookups (finding existing OAuth users)
CREATE INDEX IF NOT EXISTS idx_users_provider ON users(auth_provider, provider_user_id)
    WHERE provider_user_id IS NOT NULL;

-- Add constraint to ensure email users have passwords
-- OAuth users can have null passwords
ALTER TABLE users ADD CONSTRAINT check_auth_password
    CHECK (
        (auth_provider = 'email' AND password_hash IS NOT NULL) OR
        (auth_provider IN ('google', 'apple') AND provider_user_id IS NOT NULL)
    );
