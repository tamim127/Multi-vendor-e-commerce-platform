import crypto from 'node:crypto';
import { AppError } from '@/server/security/http';

export interface ChargeRequest {
  orderId: string;
  amountMinor: number;
  currency: string;
  /** Only honoured by the test provider. */
  testOutcome?: 'succeed' | 'decline';
}

export interface ChargeResult {
  status: 'succeeded' | 'declined';
  reference: string;
  failureReason?: string;
}

/**
 * Seam for a payment processor. A real one belongs here, together with its
 * signed webhook endpoint (asynchronous capture is not modelled yet).
 */
export interface PaymentProvider {
  readonly name: string;
  readonly testMode: boolean;
  charge(request: ChargeRequest): Promise<ChargeResult>;
}

/** TEST MODE ONLY. Moves no money. */
const testProvider: PaymentProvider = {
  name: 'test',
  testMode: true,
  async charge(request) {
    const reference = `test_${crypto.randomUUID()}`;
    return request.testOutcome === 'decline'
      ? { status: 'declined', reference, failureReason: 'Test decline requested.' }
      : { status: 'succeeded', reference };
  },
};

/**
 * Disabled unless PAYMENT_PROVIDER=test, and the test provider is never allowed
 * when NODE_ENV=production. Returns null when no provider is configured.
 */
export function getPaymentProvider(): PaymentProvider | null {
  if (process.env['PAYMENT_PROVIDER'] !== 'test') return null;
  if (process.env.NODE_ENV === 'production') {
    throw new AppError(
      'Test payments cannot run in production.',
      503,
      'PAYMENT_TEST_MODE_FORBIDDEN'
    );
  }
  return testProvider;
}
