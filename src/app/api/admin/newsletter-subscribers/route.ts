import { adminInboxRoute, type InboxHandler } from '../detail-route';

export const dynamic = 'force-dynamic';

export const GET: InboxHandler = adminInboxRoute('promotions:read', 'newsletter', 'GET /api/admin/newsletter-subscribers');
