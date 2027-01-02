# Aureon design system

Brand: gold on ink, warm ivory neutrals, Newsreader for display headings, Inter for everything else. Light is the default theme; dark must look equally finished.

## Rules

1. **Colour only through tokens.** No `slate-*`, `zinc-*`, `bg-white`, hex values or `dark:bg-[#...]`. If you need `dark:`, you probably picked the wrong token. Replace these as you redesign a page.
2. **Surfaces:** page `bg-canvas`, card `bg-surface` (or `surface-card`), inset `bg-surface-muted`, popover `bg-surface-elevated`, borders `border-border-subtle`.
3. **Text:** `text-fg-primary`, `text-fg-secondary`, `text-fg-muted`, `text-fg-inverse`.
4. **Gold:** `text-primary` for gold text and links (contrast-safe in both themes). `bg-accent text-accent-foreground` for gold fills, badges and highlights. Never `text-accent` on a light surface.
5. **Status:** `success`, `warning`, `destructive`, `info` as `bg-x/10 border-x/30`, with `text-fg-primary` for body copy.
6. **Always-dark band** (hero, footer, strip): add `dark bg-canvas text-fg-primary` to the wrapper. Tokens flip inside it.
7. **Type:** one `h1` per page, through `PageHeader`. Display headings `font-serif font-semibold tracking-tight`. Eyebrows `text-overline text-primary`. Numbers `tabular-nums`.
8. **Shape:** buttons and chips `rounded-full`, cards `rounded-2xl`, inputs `rounded-lg`. Shadows `shadow-(--shadow-soft)` at rest, `shadow-(--shadow-lift)` on hover.
9. **Layout:** wrap pages in `AppShell`, content in `Container` (`standard` for storefront, `wide` for consoles), vertical rhythm with `Section`. Design from 320px up; 44px touch targets; use `start`/`end`, not `left`/`right` (Arabic is RTL).
10. **Every control does something.** No fake success messages. Call the API, show loading, success and error. If there is no endpoint, say so in the UI or remove the control.
11. **Links** are `next/link`.
12. **Client code never imports** `fixtures/products.fixture`, `fixtures/seller-offers.fixture`, `fixtures/index` or `server/catalog/*`. Fetch `/api/catalog/*`. `tests/unit/client-bundle.test.ts` enforces this.

## Motion

Lenis, page cross-fade and reduced-motion handling are already global. Do not add them per page.

| Need | Use | Import |
|---|---|---|
| Section enters on scroll | `<Reveal delay y>` | `@/components/motion/reveal` |
| Grid or list in sequence | `<Stagger className="grid ...">` (it is the grid) | same |
| Count-up number | `<AnimatedCounter value format>` | `@/components/motion/animated-counter` |
| Hero CTA follows pointer | `<Magnetic>` (one or two per page) | `@/components/motion/magnetic` |
| Springy press / card lift | `<Pressable>`, `<HoverLift>` | `@/components/motion/press` |
| Enter/exit, layout moves | `motion`, `AnimatePresence` | `motion/react` |
| Custom timelines, parallax | `useGSAP`, `gsap`, `ScrollTrigger`, guard with `canAnimate()` | `@/components/motion/gsap` |

- Animate `transform` and `opacity` only. Use `useGSAP` with a `scope` so it cleans up.
- A scrolling area inside the page that should not be smooth-scrolled: add `data-lenis-prevent`. Dialogs, drawers, listboxes and menus are handled already.
- Do not put GSAP transforms on an element that also has `transition-all`; wrap it in `Reveal`.

## Components

| Component | Notes |
|---|---|
| `Button` | `gold` (main CTA), `primary`, `secondary`, `tertiary` (outline), `ghost`, `destructive`, `link`, `icon`; `loading`, `asChild` |
| `Input`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`, `Switch` | labelled form controls with error text |
| `Card`, `Badge`, `Avatar`, `Separator`, `Tabs`, `Accordion`, `Tooltip`, `DropdownMenu` | `Card interactive` for clickable cards |
| `Dialog`, `Drawer` | overlays |
| `toast({ title, description, variant })` | call from anywhere on the client; `Toaster` is mounted |
| `PageHeader`, `Breadcrumbs` | page title block |
| `EmptyState`, `ErrorState` | every list needs both, plus a loading state |
| `StatCard` | dashboard KPI |
| `Skeleton*`, `SkeletonTable`, `SkeletonPage`, `ProductCardSkeleton` | loading |
| `ProductCard` | the only product card |
| `useAddProductToCart()` | add a listed product with its real offer |
| `BrandMark` | the only logo |
| CSS: `surface-card`, `glass`, `bg-aurora`, `theme-gold-text`, `motion-safe:animate-float`, `animate-marquee` | recipes |

All UI primitives are exported from `@/components/ui`.

## Ownership

Do not edit shared files (`src/components`, `src/styles`, `src/lib`, `src/config`, `app/layout.tsx`) without telling the other engineer. `src/server` and `src/app/api` belong to backend.

### Storefront engineer

| Route (`src/app`) | Also owns | Must fix |
|---|---|---|
| `/` | | Hero and category links must use real category slugs |
| `/products`, `/search`, `/categories`, `/categories/[...slug]` | `features/catalog-discovery` | `[...slug]` must filter by the slug (today it shows everything) |
| `/deals`, `/trending`, `/new-arrivals`, `/brands` | | Each needs its own real filter or sort |
| `/products/[slug]`, `/product/[slug]` | `features/product-detail`, `features/recently-viewed` | |
| `/stores`, `/store/[slug]` | `features/seller/components/public-storefront-view` | Stores list is fixtures |
| `/cart`, `/checkout`, `/wishlist`, `/orders/track` | `features/cart`, `features/checkout`, `features/wishlist` | Tracking invents answers today |
| `/about`, `/careers`, `/press`, `/news`, `/sustainability`, `/help`, `/contact`, `/affiliate`, `/affiliates`, `/wholesale`, `/prime`, `/shipping`, `/returns` | | Forms that submit nothing; merge or redirect duplicates |
| `/privacy`, `/terms`, `/cookies`, `/compliance`, `/security` | | Readable in light theme |
| `/showcase`, `/shell-preview` | | Internal demos; remove from production |
| `robots.ts`, `sitemap.ts`, page metadata | `features/ai` customer assistant | Missing |

### Dashboards engineer

| Route (`src/app`) | Also owns | Must fix |
|---|---|---|
| `/login`, `/register`, `/account/login`, `/account/register` | `features/auth` | Check `?redirect=`; add forgot, reset and verify-email pages |
| `/account/**` | `features/account` | Password change sends nothing |
| `/seller/**` | `features/seller` (except storefront view), `features/ai/seller-ai` | |
| `/admin/**` | `features/admin`, `features/ai/admin-ai` | Lists show demo fixtures; use `/api/admin/*`; no first-record fallback for unknown IDs |

Consoles share one sidebar and header pattern: restyle `seller-layout` and `admin-layout` to the same structure.

## Known gap

The footer newsletter posts `{ email }` to `/api/newsletter`, which does not exist yet. Until backend adds it, the form shows an error.
