import { getAdminProductDetail } from '@/server/admin/admin-details';
import { adminDetailRoute, type DetailHandler } from '../../detail-route';

export const dynamic = 'force-dynamic';

export const GET: DetailHandler = adminDetailRoute('catalog:read', getAdminProductDetail, 'GET /api/admin/products/[id]');
