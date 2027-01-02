import { adminInboxRoute, type InboxHandler } from '../detail-route';

export const dynamic = 'force-dynamic';

export const GET: InboxHandler = adminInboxRoute('promotions:read', 'affiliate', 'GET /api/admin/affiliate-applications');
