import { getAdminSellerDetail } from '@/server/admin/admin-details';
import { adminDetailRoute, type DetailHandler } from '../../detail-route';

export const dynamic = 'force-dynamic';

export const GET: DetailHandler = adminDetailRoute('sellers:read', getAdminSellerDetail, 'GET /api/admin/sellers/[id]');
