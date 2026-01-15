-- Progress photos for before/after comparisons
-- Stores multiple photos over time for tracking visual progress

CREATE TABLE IF NOT EXISTS progress_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    photo_type VARCHAR(20) DEFAULT 'progress', -- 'before', 'progress', 'after'
    weight_kg DECIMAL(5,2), -- Optional: weight at time of photo
    notes TEXT, -- Optional: user notes
    taken_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for efficient querying by user
CREATE INDEX IF NOT EXISTS idx_progress_photos_user_id ON progress_photos(user_id);
CREATE INDEX IF NOT EXISTS idx_progress_photos_taken_at ON progress_photos(user_id, taken_at DESC);

-- Add before_photo_url to user_profiles for quick access to initial photo
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS before_photo_url TEXT;
