import { getAdminOrderDetail } from '@/server/admin/admin-details';
import { adminDetailRoute, type DetailHandler } from '../../detail-route';

export const dynamic = 'force-dynamic';

export const GET: DetailHandler = adminDetailRoute('orders:read', getAdminOrderDetail, 'GET /api/admin/orders/[id]');
