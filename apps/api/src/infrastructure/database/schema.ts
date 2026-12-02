import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function createDatabase(path: string): Database.Database {
  mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      api_url TEXT,
      poll_interval_seconds INTEGER,
      credential_type TEXT,
      credential_ciphertext TEXT,
      demo_event_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    );
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('user', 'admin')),
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      topic_id TEXT REFERENCES topics(id),
      conditions_json TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      deleted_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS alert_channels (
      id TEXT PRIMARY KEY,
      alert_id TEXT NOT NULL REFERENCES alerts(id),
      provider_type TEXT NOT NULL,
      destination TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      source_event_id TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      topic_id TEXT REFERENCES topics(id),
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      location TEXT,
      severity INTEGER,
      symbol TEXT,
      percentage_change REAL,
      occurred_at TEXT NOT NULL,
      received_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS alert_matches (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id),
      alert_id TEXT NOT NULL REFERENCES alerts(id),
      matched INTEGER NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(event_id, alert_id)
    );
    CREATE TABLE IF NOT EXISTS notification_deliveries (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL REFERENCES events(id),
      alert_id TEXT NOT NULL REFERENCES alerts(id),
      channel_id TEXT NOT NULL REFERENCES alert_channels(id),
      provider_type TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'succeeded', 'failed', 'retry_pending')),
      idempotency_key TEXT NOT NULL UNIQUE,
      external_message_id TEXT,
      error_details TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS delivery_history_hidden (
      delivery_id TEXT NOT NULL REFERENCES notification_deliveries(id),
      viewer_key TEXT NOT NULL,
      PRIMARY KEY (delivery_id, viewer_key)
    );
    CREATE TABLE IF NOT EXISTS delivery_attempts (
      id TEXT PRIMARY KEY,
      delivery_id TEXT NOT NULL REFERENCES notification_deliveries(id),
      attempt_number INTEGER NOT NULL,
      status TEXT NOT NULL,
      error_details TEXT,
      external_message_id TEXT,
      attempted_at TEXT NOT NULL,
      UNIQUE(delivery_id, attempt_number)
    );
  `);
  const alertColumns = db.prepare('PRAGMA table_info(alerts)').all() as { name: string }[];
  if (!alertColumns.some((column) => column.name === 'topic_id')) {
    db.exec('ALTER TABLE alerts ADD COLUMN topic_id TEXT REFERENCES topics(id)');
  }
  const eventColumns = db.prepare('PRAGMA table_info(events)').all() as { name: string }[];
  if (!eventColumns.some((column) => column.name === 'topic_id')) {
    db.exec('ALTER TABLE events ADD COLUMN topic_id TEXT REFERENCES topics(id)');
  }
  db.exec(`
    UPDATE alerts
    SET topic_id = (SELECT id FROM topics WHERE topics.slug = alerts.category)
    WHERE topic_id IS NULL;
    UPDATE events
    SET topic_id = (SELECT id FROM topics WHERE topics.slug = events.category)
    WHERE topic_id IS NULL;
    CREATE INDEX IF NOT EXISTS idx_alerts_topic_id ON alerts(topic_id);
    CREATE INDEX IF NOT EXISTS idx_events_topic_id ON events(topic_id);
  `);
  const now = new Date().toISOString();
  const seed = db.prepare(
    'INSERT OR IGNORE INTO topics (id,slug,name,description,active,demo_event_json,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)'
  );
  seed.run(
    'topic-breaking-news', 'breaking_news', 'Breaking news',
    'Important breaking news events', 1,
    JSON.stringify({ title: 'Breaking news demo', summary: 'A breaking news demo event was reported.' }),
    now, now
  );
  seed.run(
    'topic-market-movement', 'market_movement', 'Market movement',
    'Significant market movement events', 1,
    JSON.stringify({ title: 'Market movement demo', summary: 'A significant market movement was detected.', symbol: 'DEMO', percentageChange: 5.2 }),
    now, now
  );
  seed.run(
    'topic-natural-disaster', 'natural_disaster', 'Natural disaster',
    'Significant natural disaster events', 1,
    JSON.stringify({ title: 'Earthquake natural disaster demo', summary: 'A significant earthquake natural disaster was reported.', location: 'Iceland', severity: 4 }),
    now, now
  );
  db.prepare('UPDATE topics SET demo_event_json = ? WHERE id = ?').run(
    JSON.stringify({
      title: 'Earthquake natural disaster demo',
      summary: 'A significant earthquake natural disaster was reported.',
      location: 'Iceland',
      severity: 4
    }),
    'topic-natural-disaster'
  );
  return db;
}
