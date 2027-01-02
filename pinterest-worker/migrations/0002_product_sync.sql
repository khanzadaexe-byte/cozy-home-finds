ALTER TABLE pins ADD COLUMN source_hash TEXT;
ALTER TABLE pins ADD COLUMN product_snapshot_json TEXT;
ALTER TABLE pins ADD COLUMN published_at TEXT;
ALTER TABLE pins ADD COLUMN attempt_count INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_pins_pinterest_id
ON pins(pinterest_pin_id);

CREATE INDEX IF NOT EXISTS idx_pins_published
ON pins(published_at);
