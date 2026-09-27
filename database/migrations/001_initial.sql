CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'developer', 'tester', 'reporter')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bugs (
  id BIGSERIAL PRIMARY KEY,
  bug_number VARCHAR(20) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'General',
  priority VARCHAR(20) NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  severity VARCHAR(20) NOT NULL CHECK (severity IN ('minor', 'major', 'critical', 'blocker')),
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'assigned', 'in_progress', 'fixed', 'testing', 'closed', 'reopened')),
  reporter_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  assigned_to BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS comments (
  id BIGSERIAL PRIMARY KEY,
  bug_id BIGINT NOT NULL REFERENCES bugs(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  comment VARCHAR(2000) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bug_history (
  id BIGSERIAL PRIMARY KEY,
  bug_id BIGINT NOT NULL REFERENCES bugs(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  field VARCHAR(40) NOT NULL,
  old_value TEXT,
  new_value TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS bugs_status_idx ON bugs(status);
CREATE INDEX IF NOT EXISTS bugs_priority_idx ON bugs(priority);
CREATE INDEX IF NOT EXISTS bugs_assigned_to_idx ON bugs(assigned_to);
CREATE INDEX IF NOT EXISTS bugs_reporter_id_idx ON bugs(reporter_id);
CREATE INDEX IF NOT EXISTS comments_bug_id_idx ON comments(bug_id);
