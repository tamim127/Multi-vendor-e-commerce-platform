import type { NextResponse } from 'next/server';
import { requireAdminPermission } from '@/server/auth/auth-middleware';
import { listSubmissions } from '@/server/admin/admin-details';
import { parsePaging } from '@/server/commerce/public-request';
import { apiSuccess, handleApiError } from '@/server/security/http';
import type { AdminPermission } from '@/domains/admin/types/admin';

type DetailContext = { params: Promise<{ id: string }> };
export type DetailHandler = (request: Request, context: DetailContext) => Promise<NextResponse>;
export type InboxHandler = (request: Request) => Promise<NextResponse>;

export function adminDetailRoute(
  permission: AdminPermission,
  load: (id: string) => Promise<Record<string, unknown>>,
  name: string
): DetailHandler {
  return async (request: Request, context: DetailContext): Promise<NextResponse> => {
    try {
      await requireAdminPermission(request, permission);
      const { id } = await context.params;
      return apiSuccess(await load(id));
    } catch (error) {
      return handleApiError(request, error, name);
    }
  };
}

export function adminInboxRoute(
  permission: AdminPermission,
  kind: Parameters<typeof listSubmissions>[0],
  name: string
): InboxHandler {
  return async (request: Request): Promise<NextResponse> => {
    try {
      await requireAdminPermission(request, permission);
      const { page, limit } = parsePaging(request, 50);
      const { rows, total } = await listSubmissions(kind, page, limit);
      return apiSuccess(rows, { meta: { total, page, limit } });
    } catch (error) {
      return handleApiError(request, error, name);
    }
  };
}
