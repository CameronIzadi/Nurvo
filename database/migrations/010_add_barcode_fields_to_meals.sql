-- Add barcode-related fields to meals table
-- Allows tracking which meals came from barcode scans vs photo analysis

-- Source of meal data (photo analysis or barcode lookup)
ALTER TABLE meals ADD COLUMN IF NOT EXISTS source VARCHAR(20) DEFAULT 'photo';

-- Barcode number for products scanned via barcode
ALTER TABLE meals ADD COLUMN IF NOT EXISTS barcode VARCHAR(20);

-- Brand name from barcode lookup
ALTER TABLE meals ADD COLUMN IF NOT EXISTS brand VARCHAR(255);

-- Index for querying meals by source type
CREATE INDEX IF NOT EXISTS idx_meals_source ON meals(source);

-- Index for looking up meals by barcode
CREATE INDEX IF NOT EXISTS idx_meals_barcode ON meals(barcode) WHERE barcode IS NOT NULL;
