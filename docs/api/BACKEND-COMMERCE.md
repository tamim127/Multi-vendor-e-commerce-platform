# Commerce API

Endpoints added or changed for cart, checkout, orders, catalog, stores, reviews, returns, forms and the seller console. Auth, admin, customer and platform endpoints are documented elsewhere.

## Conventions

- Success: `{ "success": true, "data": ..., "meta"?: {...} }`.
- Error: `{ "success": false, "error": "message", "code": "CODE", "details"?: ..., "correlationId": "..." }`.
- Money: `{ "amountMinor": 1999, "currency": "USD" }`.
- Auth "customer" means a session cookie or `Authorization: Bearer <token>`.
- CSRF "yes": cookie-authenticated writes need the `x-csrf-token` header (value of the CSRF cookie). Bearer requests do not.
- Public forms have no CSRF token but require `Content-Type: application/json`.
- Common codes: `VALIDATION_ERROR` 400 (`details` holds field errors), `UNAUTHORIZED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `CONFLICT` 409, `PAYLOAD_TOO_LARGE` 413, `RATE_LIMITED` 429 (`details.retryAfter` seconds, `Retry-After` header), `DATABASE_UNAVAILABLE` 503.
- Paging: `?page=1&limit=24` (max 100). `meta` = `{ total, page, limit, totalPages }`.

## Cart

`GET/POST /api/cart`: request and response shapes are unchanged. Behaviour:

- An expired cart is replaced with an empty one instead of blocking new items.
- Activity extends a signed-in customer's cart for another 30 days.
- Concurrent changes to one cart are applied one at a time.

## Checkout and payment

### POST /api/checkout/validate (customer, CSRF yes, 30/min)

Request: `{ contact:{fullName,email,phone}, shipping:{address,city,state,postalCode,country}, deliveryMethod:"standard"|"express", couponCode? }`

Response `data` (new fields: `promotionDiscount`, `couponDiscount`, `discountTotal`, `couponCode`):

```json
{ "isValid": true, "contact": {}, "shipping": {}, "deliveryMethod": "standard", "estimatedDays": "3-5 business days",
  "itemsSubtotal": {}, "promotionDiscount": {}, "couponDiscount": {}, "discountTotal": {}, "couponCode": "SAVE10",
  "shippingFee": {}, "taxTotal": {}, "grandTotal": {}, "taxRatePercent": 8.25, "currency": "USD", "packageCount": 1 }
```

Errors: `COUPON_INVALID` 400 (the message says why), `VALIDATION_ERROR`.

Tax is charged on the subtotal after discounts. Promotions apply automatically (best one per item); a coupon applies to what remains.

### POST /api/coupons/validate (customer, CSRF yes, 15/min)

Request `{ "code": "SAVE10" }`, evaluated against the current cart. Response: `{ code, couponDiscount, promotionDiscount, discountTotal }`. Errors: `COUPON_INVALID`, `VALIDATION_ERROR` (empty cart). This previews only; send `couponCode` to place-order to use it.

### POST /api/checkout/place-order (customer, CSRF yes, 20/min)

Header `Idempotency-Key` (8-128 chars) is required. Generate one per checkout attempt and reuse it on retry.

Request: `{ contact, shipping, addressId?, deliveryMethod, paymentMethod:"credit_card"|"bank_transfer", couponCode?, idempotencyKey? }`

Response 201 `data`: `{ orderId, order, status:"pending_payment", paymentStatus:"pending_payment", paymentGatewayVerified:false, fulfillmentStatus, discountTotalMinor, couponCode, grandTotalMinor, currency, packages, message }`

Errors: `VALIDATION_ERROR` (empty cart), `COUPON_INVALID`, `CONFLICT` (out of stock, 3 unpaid orders already open, key reused with a different body), `MAINTENANCE_MODE` 503.

A second concurrent checkout of the same cart gets 400 "cart is empty" instead of a duplicate order.

### GET /api/checkout/payment-config (public)

`{ enabled, provider: "test"|null, testMode }`. Hide the pay button when `enabled` is false. When `testMode` is true, show a visible "Test mode, no money is charged" label.

### POST /api/checkout/pay (customer, CSRF yes, 10/min)

Request `{ orderId, testOutcome?: "succeed"|"decline" }`. Response `{ orderId, status:"confirmed", paymentStatus:"paid", testMode, reference }`.

Errors: `PAYMENT_NOT_CONFIGURED` 503 (the default), `PAYMENT_TEST_MODE_FORBIDDEN` 503, `PAYMENT_DECLINED` 402, `CONFLICT` (not awaiting payment), `NOT_FOUND`.

There is no real payment provider. The test provider needs `PAYMENT_PROVIDER=test` and is refused when `NODE_ENV=production`.

## Orders

- `GET /api/orders` and `GET /api/orders/[id]` return `discountTotal`, `taxTotal` and `couponCode`. Admins can read other customers' orders only with `orders:read`.
- `PATCH /api/orders/[id]` `{ action:"cancel", reason? }`: cancelling a paid order restocks it, sets `paymentStatus:"refund_pending"` and opens a refund request. 409 once anything has shipped.

New order values to handle in the UI: `paymentStatus` can be `pending_payment`, `paid`, `failed`, `refund_pending`, `partially_refunded`, `refunded`.

### POST /api/order-tracking (public, 10/min)

Request `{ orderId, email }` (checkout contact email or account email).

```json
{ "orderId": "", "status": "", "paymentStatus": "", "fulfillmentStatus": "", "createdAt": "", "estimatedDelivery": "",
  "destination": { "city": "", "country": "" },
  "packages": [{ "packageNumber": "", "status": "", "carrier": null, "trackingNumber": null,
                 "dispatchedAt": null, "deliveredAt": null, "items": [{ "title": "", "quantity": 1 }] }],
  "timeline": [{ "scope": "order", "status": "", "at": "" }] }
```

A wrong id and a wrong email both give 404.

## Returns and refunds

Customer only; 30 days from delivery.

| Request | Response `data` |
|---|---|
| `GET /api/returns` | `{ returns:[{returnId,orderId,reason,itemsSummary,status,estimatedRefund,createdAt}], refunds:[{refundId,orderId,reason,status,gatewayStatus,amount,createdAt}] }` |
| `GET /api/returns?orderId=` | `{ orderId, returnWindowDays, items:[{orderItemId,title,quantity,returnableQuantity,ineligibleReason:"not_delivered"\|"window_closed"\|"already_requested"\|null}] }` |
| `POST /api/returns` (CSRF, 10/min) `{ orderId, reason (5-1000), items:[{orderItemId,quantity}] }` | 201 `{ returnId, orderId, status:"requested", estimatedRefund }` |

## Reviews

| Request | Notes |
|---|---|
| `GET /api/reviews?productId=<id or slug>&page&limit` (public, max 50) | `{ summary:{average,count,distribution:{"1":0,...}}, reviews:[{id,productId,authorName,rating,title,content,status,isVerifiedPurchase,createdAt}], viewer:{canReview,ownReview}\|null }` |
| `POST /api/reviews` (customer, CSRF) `{ productId, rating 1-5, title 3-255, comment 10-4000 }` | 201 review. 403 if the product was never delivered to this customer, 409 if already reviewed |
| `PATCH /api/reviews` (customer, CSRF) `{ reviewId, rating?, title?, comment? }` | Own review only; moderation status is kept |

Product `rating_avg`/`rating_count` are recalculated from approved reviews whenever a review changes, replacing imported sample figures for that product.

## Catalog, stores and deals (public)

- `GET /api/catalog/products` adds `seller=<store slug>`, `deals=true`, `sort=trending`. Discounted items carry `offerSummary.compareAtPrice`. `category=<slug>` includes all subcategories.
- `GET /api/catalog/trending?category&page&limit`: ranked by paid units in the last 30 days, then rating count. `data` is a product array.
- `GET /api/catalog/new-arrivals?category&page&limit`: newest first.
- `GET /api/catalog/categories`: `productCount` now includes subcategories.
- `GET /api/catalog/categories/[slug]`: `{ category, breadcrumbs:[{id,slug,name}], children:[] }`. Use the last path segment of `/categories/a/b`.
- `GET /api/catalog/brands/[slug]`: `{ id,name,slug,logoUrl,websiteUrl,description,isVerified,productCount }`.
- `GET /api/deals?category&page&limit`: `{ products, total, totalPages, promotions:[{id,name,description,bannerText,discountPercentage,categorySlug,endsAt}] }`.
- `GET /api/stores?q&page&limit`: array of `{ id,name,slug,tagline,description,logoUrl,bannerUrl,isVerified,rating,country,productCount,joinedAt }`.
- `GET /api/stores/[slug]?q&sort&page&limit`: `{ store, products }`. Unapproved or suspended stores give 404.

Product detail: `offers[].inventory.quantityAvailable` now excludes reserved stock, and `relatedProducts` carry real prices.

## Forms (public, 5 per 10 minutes)

| Endpoint | Request | Response |
|---|---|---|
| `POST /api/contact` | `{ name, email, subject, message (10-5000), orderId? }` | 201 `{ reference }` |
| `POST /api/newsletter` | `{ email, locale?:"en"\|"bn"\|"ar"\|"hi" }` | 200 `{ subscribed: true }` (also for repeats) |
| `POST /api/affiliate` | `{ name, email, website?, audience (10-2000) }` | 201 `{ received: true }` (also for repeats) |

These are stored only. No email is sent, so the UI must not say one was.

## Seller console

All need a seller membership; `?sellerId=` selects the store. Writes need CSRF, and all except profile also need an approved store.

- `GET /api/seller/dashboard`: `{ store:{id,name,status,rating}, last30Days:<analytics>, estimatedCommission, commissionBps, awaitingShipment, recentOrders:[package], lowStock:[{offerId,title,available}] }`
- `GET /api/seller/orders`: each package now has `paymentStatus` and `fulfillable`. Disable fulfilment actions when `fulfillable` is false (shipped packages can still be marked delivered).
- `GET /api/seller/orders/[packageId]`: the package plus `deliveryMethod`, `shippingAddress` (null until paid) and `history:[{from,to,at}]`.
- `PATCH /api/seller/orders` `status:"cancelled"`: restocks and opens a refund request for the buyer.
- `POST /api/seller/products`: new optional `brandId` (default Unbranded). 409 for a duplicate product or SKU.
- `PATCH /api/seller/products/[offerId]`: `{ priceMinor?, compareAtPriceMinor?: number|null }`. Stock changes stay on `PATCH /api/seller/inventory`.
- `GET /api/seller/analytics`: revenue, order counts and trends now include paid orders only.
- `POST /api/seller/apply`: 409 for an existing store name, address or email; `REGISTRATIONS_CLOSED` 403 when disabled in settings.

## Operations

- Migration `020_commerce_features` must be applied.
- `PAYMENT_PROVIDER=test` enables test payments outside production.
- `RESERVATION_TTL_MINUTES` (default 30) sets how long unpaid orders hold stock.
