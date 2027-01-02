# Backend platform API: auth, admin, AI, customer, health

For frontend engineers and whoever deploys. Only new or changed behaviour is listed in detail.

## Rules for every `/api/*` request

**Auth.** Either the `aureon_session` cookie (set by login/register) or `Authorization: Bearer <token>`.

**CSRF.** A cookie-authenticated `POST`, `PATCH`, `PUT` or `DELETE` must send `x-csrf-token` equal to the
`aureon_csrf` cookie (`src/lib/http/csrf.ts` builds the header). Bearer requests do not need it.
A browser write from another site is rejected with 403.

**Error shape**

```json
{ "success": false, "error": "message", "code": "CODE", "details": {}, "correlationId": "req-..." }
```

| Status | code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | `details` is usually `{ "field": ["message"] }` |
| 401 | `UNAUTHORIZED` | Not signed in, or session expired or revoked |
| 403 | `FORBIDDEN` | Missing role or permission, bad CSRF token, cross-site write |
| 404 | `NOT_FOUND` | Missing, or not yours |
| 409 | `CONFLICT` | Duplicate or state conflict |
| 413 | `PAYLOAD_TOO_LARGE` | Body over the route limit (default 256 KB) |
| 429 | `RATE_LIMITED` | `Retry-After` header and `details.retryAfter` (seconds) |
| 503 | `DATABASE_UNAVAILABLE` | Retry later |

**429 can come from any endpoint.** Show a "wait N seconds" message.
Baseline per client IP per minute: 600 requests, of which 120 writes, of which 30 under `/api/checkout/`.

**No CORS.** The API is same-origin only.

## Auth

The `customer` object is unchanged. `session` below means `{ token, csrfToken, expiresIn, expiresAt }`.
Both cookies are set whenever a session is returned.

### POST /api/auth/change-password (new)

Auth: session. CSRF: yes (cookie).

```json
{ "currentPassword": "...", "newPassword": "...", "confirmNewPassword": "..." }
```

`newPassword`: 8 to 128 characters with upper case, lower case, number and symbol, different from the current one.

200: `{ "success": true, "data": { "changed": true, ...session } }`

Every other session is signed out and the caller gets a new session. **Re-read the CSRF cookie afterwards.**

Errors: 400 (`details.currentPassword` when wrong, or `details.newPassword`), 401, 403, 409, 429 (5 attempts per 15 min).

### POST /api/auth/login

Auth: none. Body `{ "email", "password", "rememberMe"? }`. 200 `data: { customer, ...session }`.

Errors: 400, 401 `Invalid email or password.`, 403 (suspended account, only after a correct password), 429.

- Changed: the "account locked" 403 is gone. Too many failures give 429.
- Limits: 5 failures per email and IP per 15 minutes; 100 per email per hour across IPs (waived for an IP
  that signed in before); 10 requests per IP per minute. A password reset clears the email's blocks.

### POST /api/auth/register

Unchanged body and response (201). 409 if the email exists. 10 per IP per minute.

### POST /api/auth/forgot-password

Auth: none. Body `{ "email" }`. Always 200:

```json
{ "success": true, "data": { "accepted": true, "message": "If an account matches that email, ..." } }
```

Changed: `emailDelivery` was removed. At most 3 emails per address per hour. 5 requests per IP per minute.

### POST /api/auth/reset-password

Auth: none. Body `{ "token", "newPassword" }`. 200 `data: { reset: true, message }`.
Changed: `newPassword` now follows the same strength rules as registration. 400, 429 (10 per minute).

### POST /api/auth/verify-email

Body `{ "token" }` (no auth) returns `{ verified: true }`. Body `{ "resend": true }` (session, CSRF) returns
`{ verified: false, emailDelivery }`. Resend is limited to 3 per hour. 400, 401, 403, 429.

### POST /api/auth/refresh

Session, CSRF. Returns `data: session`. The remember-me lifetime is now kept. A token can be rotated once:
a second parallel call gets 401.

### POST /api/auth/logout, POST /api/auth/me

Logout now returns 200 and clears cookies for an already expired session.
`POST /api/auth/me` (alias of logout) now requires CSRF. `logout-all` and `GET /api/auth/me` are unchanged.

## AI

Success bodies are the provider result (unchanged, no `success` wrapper). Provider errors:
`{ "error", "code", "isRetryable" }`. Auth, validation and rate errors use the standard shape.
A platform-wide daily cap (default 5000 calls) also returns 429.

| Endpoint | Auth | CSRF | Body limit | Rate |
|---|---|---|---|---|
| POST /api/ai/assistant | optional | no | 128 KB | 10/min anonymous per IP, 30/min per user |
| POST /api/ai/seller | seller member (**new**) | yes | 32 KB | 20/min per user |
| POST /api/ai/admin | admin with `analytics:read` (**new**) | yes | 4 KB | 10/min per user |

- assistant: `{ "prompt": "1..2000 chars", "history"?: [{ "role": "user"|"assistant", "content" }] }`.
  At most 20 history entries, each cut to 4000 characters. Role `system` is rejected.
- seller: `{ productTitle?, rawNotes?, brandName?, category?, keyFeatures?, targetAudience?, language? }`.
- admin: `{ "timeframe"?: "last_7_days"|"last_30_days"|"last_quarter" }`.

**Frontend action:** the seller and admin AI screens must now send the session and `x-csrf-token`.

## Customer

| Endpoint | Change |
|---|---|
| POST /api/customer/addresses | At most 20 per account (400). Max lengths: fullName 255, streetAddress(2) 500, city and stateOrProvince 128, postalCode 32, phoneNumber 64 |
| PATCH /api/customer/addresses/{id} | Same max lengths |
| GET /api/orders/{id} | Admins see other customers' orders only with `orders:read`; otherwise 404 |

`preferences.twoFactorEnabled` is still stored but **no two-factor check exists**. Hide that toggle.

## Admin detail and inbox endpoints (new, live)

All are `GET`, need an admin session with the permission shown, and use the standard
`{ success, data }` envelope. 401, 403, and 404 for an unknown id. Money is `{ amountMinor, currency, ... }`; dates are ISO strings.

| Endpoint | Permission |
|---|---|
| /api/admin/products/{id} | `catalog:read` |
| /api/admin/sellers/{id} | `sellers:read` |
| /api/admin/orders/{id} | `orders:read` |
| /api/admin/customers/{id} | `customers:read` |

**Product**
`{ id, slug, sku, title:{en,bn,ar,hi}, description:{en,bn,ar,hi}, brand:{id,name}, category:{id,name}, specifications, tags,
images:[url], isActive, moderationStatus, moderationReason, isSpecVerified, sourceProvenance, rating:{average,count},
offers:[{offerId,sellerId,sellerName,sellerStatus,sku,condition,price,stockQuantity,reservedQuantity,inventoryState}],
sales:{unitsSold,revenue}, history:[AuditEntry], createdAt, updatedAt }`

**Seller**
`{ id, name, slug, email, tier, status, isVerified, tagline, description,
business:{legalName,taxId,registrationNumber,country,contactPhone,payoutAccount}, rating:{average,count},
members:[{customerId,email,name,role,status}],
applications:[{id,storeName,storeDescription,status,reviewerNotes,submittedAt,decidedAt}],
offers:[{offerId,productId,productTitle,productModerationStatus,sku,price,stockQuantity,inventoryState}] (latest 100),
totals:{offers,packages,gmv}, history:[AuditEntry], createdAt, updatedAt }`
`taxId` and `payoutAccount` are masked to the last four characters.

**Order**
`{ orderId, status, paymentStatus, fulfillmentStatus, paymentMethod, deliveryMethod, customer:{id,email,name}, contactEmail,
shippingAddress, itemsSubtotal, discountTotal, couponCode, shippingTotal, taxTotal, grandTotal,
packages:[{packageId,packageNumber,sellerId,sellerName,status,carrier,trackingNumber,subtotal,shipping,dispatchedAt,deliveredAt}],
items:[{orderItemId,packageId,productId,sellerId,sku,title,quantity,unitPrice,lineTotal,fulfillmentStatus}],
payments:[{paymentId,provider,reference,status,testMode,amount,createdAt}],
refunds:[{refundId,status,gatewayStatus,reason,amount,createdAt}],
returns:[{returnId,status,reason,itemsSummary,estimatedRefund,createdAt}],
timeline:[{scope,packageId,previousStatus,newStatus,actorRole,reason,at}], notes:[{id,authorName,note,at}], createdAt, updatedAt }`

**Customer**
`{ id, email, name, phone, status, role, adminRole, emailVerified, createdAt, lastLoginAt, ordersCount, totalSpent,
orders:[{orderId,status,paymentStatus,itemCount,grandTotal,createdAt}] (latest 50),
addresses:[{id,label,fullName,streetAddress,streetAddress2,city,stateOrProvince,postalCode,countryCode,phoneNumber}],
returns:[{returnId,orderId,status,estimatedRefund,createdAt}], refunds:[{refundId,orderId,status,amount,createdAt}], history:[AuditEntry] }`
`totalSpent` leaves out cancelled and unpaid orders.

`AuditEntry` = `{ action, actorName, actorRole, outcome, metadata, at }`.

**Public form inboxes.** `?page=1&limit=50` (max 100), newest first, `meta: { total, page, limit }`.

| Endpoint | Permission | Row |
|---|---|---|
| /api/admin/contact-messages | `customers:read` | `{ id,name,email,subject,message,orderId,status,createdAt }` |
| /api/admin/affiliate-applications | `promotions:read` | `{ id,name,email,website,audience,status,createdAt }` |
| /api/admin/newsletter-subscribers | `promotions:read` | `{ id,email,locale,status,createdAt }` |

## Admin

### PATCH /api/admin/customers

Auth: `customers:moderate`. CSRF: yes. Body `{ "customerId", "status": "active"|"suspended"|"locked", "note"? }`.

New errors: 403 for your own account, or for any admin account unless you are `super_admin`;
409 when suspending the last active super admin.

### POST /api/admin/coupons

Auth: `promotions:write`. CSRF: yes. Create (201):

```json
{ "mode": "create", "code": "SAVE10", "description": "", "discountType": "percentage", "discountValue": 10,
  "minOrderMinor": 0, "maxDiscountMinor": 500, "usageLimit": 100, "perCustomerLimit": 1,
  "startsAt": "2027-01-10T00:00:00Z", "expiresAt": "2027-02-01T00:00:00Z" }
```

Only `mode`, `code` and `discountValue` are required. `discountType` is `percentage` (1 to 100) or `fixed_amount` (minor units).
`maxDiscountMinor` is the cap. Omitted limits mean unlimited. `expiresAt` must be in the future and after `startsAt`.
Toggle (200): `{ "mode": "toggle", "couponId" }`. Errors: 400, 404, 409 (code exists).
Responses and `GET` return database rows in snake_case (`max_discount_minor`, `usage_limit`, `current_usage_count`,
`per_customer_limit`, `starts_at`, `expires_at`, `is_active`).

### POST and PATCH /api/admin/promotions

Auth: `promotions:write`. CSRF: yes.

- POST (201): `{ name, description?, discountPercentage (1-100), bannerText?, targetCategoryId?, startsAt?, endsAt? }`.
  No `targetCategoryId` means the whole store; a category includes its subcategories. `endsAt` must be in the future and after `startsAt`.
- PATCH (200, **new**): `{ promotionId, isActive? }`. Without `isActive` the state is flipped. 404 if unknown.

Rows are snake_case (`target_category_id`, `starts_at`, `ends_at`, `is_active`).

### PATCH /api/admin/returns

Auth: `orders:write`. CSRF: yes. Body `{ returnId, status: "approved"|"rejected"|"completed", adminNote? }`.

Allowed moves: `requested` to `approved` or `rejected`; `approved` to `completed`. Anything else is 409.

- `approved` opens a pending refund request for the estimated refund. The response adds `refund_request_id`
  (null if nothing is left to refund).
- `completed` means the goods arrived: the returned units go back into stock.

### PATCH /api/admin/refunds

Unchanged body. A request can now be decided only once (409 afterwards). Approval still needs `PAYMENT_GATEWAY_SECRET`;
no money moves automatically.

### Other changes

- `GET /api/admin/customers`: `totalSpent` now leaves out cancelled and unpaid orders.
- `GET /api/orders` and `GET /api/orders/{id}`: each order has `discountTotal`, `taxTotal` (Money) and `couponCode` (omitted when none).
- Duplicates now return 409 and bad references 400, instead of 500 or 503.

## Redirect parameter

`/login` and `/register` drop a `?redirect=` that is not a same-site path. Client code that navigates to a
redirect value should still use `safeRedirectPath()` from `src/lib/http/safe-redirect.ts`.

## Health checks

| Endpoint | Use | Response |
|---|---|---|
| GET /api/health | liveness (restart the instance) | 200, no database access |
| GET /api/ready | load balancer target check | 200 `{ "ready": true, "latencyMs" }`, or 503 with `reason` when the database is down or migrations are pending |

Both are exempt from rate limits.

Each instance also prunes sessions that expired or were revoked over 30 days ago, once an hour.

## Deployment

1. `npm run db:migrate` before starting new instances (migration 009 adds the shared rate limit table).
2. Create the first admin. There is no default password:
   `node scripts/create-admin.mjs --email you@company.com` (prompts for the password, or reads `ADMIN_PASSWORD`).
3. Behind a load balancer set `TRUSTED_PROXY=true` and make the app port unreachable except through it.
   Without this there is no trustworthy client IP: per-IP limits become one shared ceiling at 20 times the
   value, and login is limited per email only (30 per 15 minutes).

| Variable | Default | Purpose |
|---|---|---|
| `TRUSTED_PROXY` | off | Trust `x-forwarded-for` from your proxy |
| `TRUSTED_PROXY_HOPS` | 1 | Number of proxies that append to the header |
| `CLIENT_IP_HEADER` | unset | Single-value edge header, e.g. `cf-connecting-ip` |
| `API_RATE_LIMIT_PER_MINUTE` | 600 | Baseline per IP (writes get one fifth) |
| `AI_DAILY_REQUEST_LIMIT` | 5000 | AI calls per day, all users |
| `DB_SSL_CA` | unset | CA certificate (PEM text or file path) |
| `DB_SSL_REJECT_UNAUTHORIZED` | true | `false` disables certificate checks; avoid |
| `PAYMENT_PROVIDER` | unset | `test` enables the fake provider; refused in production |
| `PAYMENT_GATEWAY_SECRET` | unset | Required to approve a refund |
| `DB_POOL_MAX` | 20 | Per instance; instances x this must stay below PostgreSQL `max_connections` |
| `NEXT_PUBLIC_APP_URL` | localhost | Set the `https://` URL at build time (secure cookies, CSP upgrade) |
| `RESEND_API_KEY`, `EMAIL_FROM` | unset | Without them no verification or reset email is sent |

**TLS change:** the database certificate is now verified in production. A provider with a private CA needs `DB_SSL_CA`.

## Dependency advisories (`pnpm audit --prod`)

Clean as of this change: zod is on 4.x, and `package.json` overrides pin patched `cross-spawn` (via `argon2 > cross-env`) and `semver` (via `next > styled-jsx`). CI fails on new high or critical advisories.
