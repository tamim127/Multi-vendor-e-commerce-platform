import { getAdminCustomerDetail } from '@/server/admin/admin-details';
import { adminDetailRoute, type DetailHandler } from '../../detail-route';

export const dynamic = 'force-dynamic';

export const GET: DetailHandler = adminDetailRoute('customers:read', getAdminCustomerDetail, 'GET /api/admin/customers/[id]');
