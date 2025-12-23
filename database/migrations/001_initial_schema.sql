-- Ophem Database Schema
-- Run this migration to set up the initial database structure

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    cognito_sub VARCHAR(255) UNIQUE,
    tier VARCHAR(20) DEFAULT 'free' CHECK (tier IN ('free', 'pro')),
    subscription_status VARCHAR(50) CHECK (subscription_status IN ('active', 'canceled', 'expired', 'trial')),
    trial_ends_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Index for email lookups
CREATE INDEX idx_users_email ON users(email);

-- ============================================
-- USER PROFILES TABLE
-- ============================================
CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    height_cm DECIMAL(5,2),
    weight_kg DECIMAL(5,2),
    age INTEGER CHECK (age >= 13 AND age <= 120),
    gender VARCHAR(20) CHECK (gender IN ('male', 'female', 'other')),
    goal VARCHAR(50) CHECK (goal IN ('lose_weight', 'gain_weight', 'maintain')),
    intensity VARCHAR(20) CHECK (intensity IN ('low', 'medium', 'high')),
    target_weight_change_per_week DECIMAL(4,2),
    allergies TEXT[] DEFAULT '{}',
    food_dislikes TEXT[] DEFAULT '{}',
    medical_conditions TEXT[] DEFAULT '{}',
    metabolic_adjustment_factor DECIMAL(4,3) DEFAULT 1.000,
    has_completed_onboarding BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================
-- PROGRAMS TABLE
-- ============================================
CREATE TABLE programs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    meal_plan JSONB NOT NULL,
    exercise_plan JSONB,
    daily_calories INTEGER,
    daily_protein_g INTEGER,
    daily_carbs_g INTEGER,
    daily_fat_g INTEGER,
    water_intake_ml INTEGER,
    tips TEXT[] DEFAULT '{}',
    notes TEXT,
    source VARCHAR(50) DEFAULT 'ai_generated' CHECK (source IN ('ai_generated', 'user_uploaded')),
    is_active BOOLEAN DEFAULT TRUE,
    is_uploaded BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Index for user's active program
CREATE INDEX idx_programs_user_active ON programs(user_id, is_active) WHERE is_active = TRUE;

-- ============================================
-- MEALS TABLE
-- ============================================
CREATE TABLE meals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    image_url VARCHAR(500),
    food_name VARCHAR(255),
    portion_size VARCHAR(100),
    calories DECIMAL(6,2),
    protein_g DECIMAL(5,2),
    carbs_g DECIMAL(5,2),
    fat_g DECIMAL(5,2),
    saturated_fat_g DECIMAL(5,2),
    fiber_g DECIMAL(5,2),
    sodium_mg DECIMAL(7,2),
    confidence DECIMAL(3,2),
    meal_type VARCHAR(50) CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
    notes TEXT,
    logged_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Index for fetching user's meals by date
CREATE INDEX idx_meals_user_logged ON meals(user_id, logged_at DESC);

-- ============================================
-- CHAT HISTORY TABLE
-- ============================================
CREATE TABLE chat_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Index for fetching chat history
CREATE INDEX idx_chat_user_created ON chat_history(user_id, created_at DESC);

-- ============================================
-- WEIGHT REPORTS TABLE (for metabolic learning)
-- ============================================
CREATE TABLE weight_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    reported_weight_kg DECIMAL(5,2) NOT NULL,
    predicted_weight_kg DECIMAL(5,2),
    difference_kg DECIMAL(5,2) GENERATED ALWAYS AS (reported_weight_kg - predicted_weight_kg) STORED,
    reported_at TIMESTAMP DEFAULT NOW()
);

-- Index for fetching weight reports
CREATE INDEX idx_weight_reports_user ON weight_reports(user_id, reported_at DESC);

-- ============================================
-- SUBSCRIPTIONS TABLE (for RevenueCat tracking)
-- ============================================
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    revenuecat_customer_id VARCHAR(255),
    product_id VARCHAR(100),
    status VARCHAR(50) CHECK (status IN ('active', 'canceled', 'expired', 'billing_issue', 'trial')),
    purchased_at TIMESTAMP,
    expires_at TIMESTAMP,
    platform VARCHAR(20) CHECK (platform IN ('ios', 'web')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Index for active subscriptions
CREATE INDEX idx_subscriptions_user_active ON subscriptions(user_id, status) WHERE status = 'active';

-- ============================================
-- DAILY SUMMARIES TABLE (for dashboard)
-- ============================================
CREATE TABLE daily_summaries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    total_calories DECIMAL(7,2) DEFAULT 0,
    total_protein_g DECIMAL(6,2) DEFAULT 0,
    total_carbs_g DECIMAL(6,2) DEFAULT 0,
    total_fat_g DECIMAL(6,2) DEFAULT 0,
    meals_logged INTEGER DEFAULT 0,
    projected_weight_change_kg DECIMAL(4,3),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, date)
);

-- Index for fetching daily summaries
CREATE INDEX idx_daily_summaries_user_date ON daily_summaries(user_id, date DESC);

-- ============================================
-- TRIGGERS FOR updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at
    BEFORE UPDATE ON user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_programs_updated_at
    BEFORE UPDATE ON programs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at
    BEFORE UPDATE ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_daily_summaries_updated_at
    BEFORE UPDATE ON daily_summaries
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
