-- ==============================================================================
-- MIGRATION 020: DISCOUNTS, RETURNS, PAYMENTS, OUTREACH, REVIEW AGGREGATES
-- ==============================================================================

ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS discount_total_minor INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(64),
    ADD COLUMN IF NOT EXISTS contact_email VARCHAR(255);

-- One order per customer idempotency key (older duplicates keep their order, lose the key)
UPDATE orders o SET idempotency_key = NULL
 WHERE o.idempotency_key IS NOT NULL
   AND EXISTS (SELECT 1 FROM orders d
               WHERE d.customer_id = o.customer_id AND d.idempotency_key = o.idempotency_key
                 AND d.id < o.id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_customer_idempotency
    ON orders(customer_id, idempotency_key) WHERE idempotency_key IS NOT NULL;

ALTER TABLE coupons ADD COLUMN IF NOT EXISTS per_customer_limit INT;

CREATE TABLE IF NOT EXISTS coupon_redemptions (
    id VARCHAR(64) PRIMARY KEY,
    coupon_id VARCHAR(64) NOT NULL REFERENCES coupons(id) ON DELETE CASCADE,
    order_id VARCHAR(64) NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
    customer_id VARCHAR(64) NOT NULL,
    discount_minor INT NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'applied',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_customer
    ON coupon_redemptions(coupon_id, customer_id) WHERE status = 'applied';

ALTER TABLE return_requests
    ADD COLUMN IF NOT EXISTS refund_amount_minor INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS currency VARCHAR(8) NOT NULL DEFAULT 'USD';
CREATE INDEX IF NOT EXISTS idx_return_requests_customer ON return_requests(customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS return_request_items (
    return_id VARCHAR(64) NOT NULL REFERENCES return_requests(id) ON DELETE CASCADE,
    order_item_id VARCHAR(64) NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
    quantity INT NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (return_id, order_item_id)
);

CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(64) PRIMARY KEY,
    order_id VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    provider VARCHAR(32) NOT NULL,
    provider_reference VARCHAR(128) NOT NULL,
    amount_minor INT NOT NULL,
    currency VARCHAR(8) NOT NULL,
    status VARCHAR(32) NOT NULL,
    test_mode BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

CREATE TABLE IF NOT EXISTS contact_messages (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    email VARCHAR(255) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    order_id VARCHAR(64),
    status VARCHAR(32) NOT NULL DEFAULT 'new',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    locale VARCHAR(8) NOT NULL DEFAULT 'en',
    status VARCHAR(32) NOT NULL DEFAULT 'subscribed',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS affiliate_applications (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    website VARCHAR(500),
    audience TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'pending_review',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO brands (id, name, slug, is_verified)
VALUES ('brand-unbranded', 'Unbranded', 'unbranded', FALSE)
ON CONFLICT DO NOTHING;

-- Product rating follows approved reviews, including admin moderation changes
CREATE OR REPLACE FUNCTION refresh_product_rating() RETURNS trigger AS $$
DECLARE
    pid VARCHAR(64) := COALESCE(NEW.product_id, OLD.product_id);
BEGIN
    UPDATE products SET
        rating_avg = COALESCE((SELECT ROUND(AVG(rating), 2) FROM reviews WHERE product_id = pid AND status = 'approved'), 0),
        rating_count = (SELECT COUNT(*) FROM reviews WHERE product_id = pid AND status = 'approved'),
        updated_at = NOW()
    WHERE id = pid;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_reviews_rating ON reviews;
CREATE TRIGGER trg_reviews_rating
    AFTER INSERT OR DELETE OR UPDATE OF status, rating ON reviews
    FOR EACH ROW EXECUTE FUNCTION refresh_product_rating();
