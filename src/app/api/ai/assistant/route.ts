import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAIProvider } from '@/domains/ai/providers/factory';
import { appLogger } from '@/lib/observability/logger';
import { extractOrGenerateCorrelationId } from '@/lib/observability/request-context';
import { getAuthContext } from '@/server/auth/auth-middleware';
import { enforceRateLimit } from '@/server/security/rate-limiter';
import { handleApiError, readJsonBody } from '@/server/security/http';
import { enforceAiDailyBudget } from '../budget';
import { AIError } from '@/domains/ai/utils/error-normalizer';

const RequestSchema = z.object({
  prompt: z.string().trim().min(1, 'Prompt is required').max(2000),
  history: z
    .array(
      z.object({
        // No 'system': clients must not be able to inject instructions
        role: z.enum(['user', 'assistant']),
        content: z.string().transform((value) => value.slice(0, 4000)),
      })
    )
    .max(20)
    .optional(),
});

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<NextResponse> {
  const correlationId = extractOrGenerateCorrelationId(request.headers);
  const logger = appLogger.child({ correlationId, endpoint: '/api/ai/assistant' });

  try {
    // Public endpoint: signed-in users get their own, larger allowance
    const auth = await getAuthContext(request);
    await enforceRateLimit(request, {
      name: 'ai_assistant',
      maxRequests: auth ? 30 : 10,
      windowSeconds: 60,
      subject: auth?.customer.id,
    });
    await enforceAiDailyBudget(request);

    const body = await readJsonBody(request, 131_072);
    const parsed = RequestSchema.safeParse(body);

    if (!parsed.success) {
      logger.warn('Invalid AI assistant request payload', { errors: parsed.error.issues });
      return NextResponse.json(
        {
          error: 'Invalid request',
          details: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }

    const { prompt, history } = parsed.data;
    logger.info('Processing AI customer assistant query', { promptLength: prompt.length });

    const provider = getAIProvider();
    const result = await provider.generateAssistantResponse(prompt, history);

    return NextResponse.json(result, {
      status: 200,
      headers: {
        'x-correlation-id': correlationId,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    if (err instanceof AIError) {
      logger.error(`AI provider error: ${err.message}`, { code: err.code });
      return NextResponse.json(
        {
          error: err.code === 'UNKNOWN_ERROR' ? 'The AI request failed.' : err.message,
          code: err.code,
          isRetryable: err.isRetryable,
        },
        { status: err.statusCode }
      );
    }

    return handleApiError(request, err, 'POST /api/ai/assistant');
  }
}
