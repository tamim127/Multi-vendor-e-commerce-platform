import { adminInboxRoute, type InboxHandler } from '../detail-route';

export const dynamic = 'force-dynamic';

export const GET: InboxHandler = adminInboxRoute('customers:read', 'contact', 'GET /api/admin/contact-messages');
