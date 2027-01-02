DROP TRIGGER IF EXISTS trg_reviews_rating ON reviews;
DROP FUNCTION IF EXISTS refresh_product_rating();
DROP TABLE IF EXISTS affiliate_applications;
DROP TABLE IF EXISTS newsletter_subscribers;
DROP TABLE IF EXISTS contact_messages;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS return_request_items;
DROP INDEX IF EXISTS idx_return_requests_customer;
ALTER TABLE return_requests DROP COLUMN IF EXISTS refund_amount_minor, DROP COLUMN IF EXISTS currency;
DROP TABLE IF EXISTS coupon_redemptions;
ALTER TABLE coupons DROP COLUMN IF EXISTS per_customer_limit;
DROP INDEX IF EXISTS uq_orders_customer_idempotency;
ALTER TABLE orders
    DROP COLUMN IF EXISTS discount_total_minor,
    DROP COLUMN IF EXISTS coupon_code,
    DROP COLUMN IF EXISTS contact_email;
