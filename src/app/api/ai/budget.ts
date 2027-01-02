import { enforceRateLimit } from '@/server/security/rate-limiter';

/** Platform-wide daily cap on AI calls, so abuse cannot run up an unbounded provider bill. */
export async function enforceAiDailyBudget(request: Request): Promise<void> {
  await enforceRateLimit(request, {
    name: 'ai_daily',
    maxRequests: Number(process.env['AI_DAILY_REQUEST_LIMIT']) || 5000,
    windowSeconds: 86_400,
    subject: 'platform',
  });
}
