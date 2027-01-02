PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  automation_enabled INTEGER NOT NULL DEFAULT 0,
  interval_minutes INTEGER NOT NULL DEFAULT 60,
  last_scan_at TEXT,
  next_publish_at TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO settings (id) VALUES (1);

CREATE TABLE IF NOT EXISTS pins (
  id TEXT PRIMARY KEY,
  product_id TEXT,
  pin_type TEXT NOT NULL DEFAULT 'product',
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT,
  media_key TEXT,
  product_url TEXT NOT NULL,
  board_id TEXT,
  keywords_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending',
  scheduled_at TEXT,
  pinterest_pin_id TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pins_status_schedule
ON pins(status, scheduled_at);

CREATE INDEX IF NOT EXISTS idx_pins_product
ON pins(product_id);

CREATE TABLE IF NOT EXISTS boards (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category_key TEXT,
  pinterest_board_id TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS publishing_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pin_id TEXT NOT NULL,
  action TEXT NOT NULL,
  status TEXT NOT NULL,
  message TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_history_pin
ON publishing_history(pin_id);
