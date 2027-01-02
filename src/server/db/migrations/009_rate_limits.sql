-- ==============================================================================
-- MIGRATION 009: SHARED RATE LIMIT BUCKETS
-- Fixed-window counters shared by every application instance behind the load balancer.
-- UNLOGGED: counters are disposable, so skip WAL (they reset after a database crash).
-- ==============================================================================

CREATE UNLOGGED TABLE IF NOT EXISTS rate_limit_buckets (
    key VARCHAR(255) PRIMARY KEY,
    hits INT NOT NULL,
    reset_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_buckets_reset ON rate_limit_buckets(reset_at);
