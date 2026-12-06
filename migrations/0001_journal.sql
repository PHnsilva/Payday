CREATE TABLE IF NOT EXISTS account_cycles (
  account TEXT PRIMARY KEY,
  owner TEXT,
  expires_at INTEGER NOT NULL DEFAULT 0,
  op_key TEXT UNIQUE,
  destination TEXT CHECK (destination IN ('turbinado','cartao')),
  amount_cents INTEGER CHECK (amount_cents > 0),
  CHECK ((op_key IS NULL AND destination IS NULL AND amount_cents IS NULL)
      OR (op_key IS NOT NULL AND destination IS NOT NULL AND amount_cents IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS confirmed_deposits (
  op_key TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  destination TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  confirmed_at INTEGER NOT NULL
);
