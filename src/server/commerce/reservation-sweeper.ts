import { appLogger } from '@/lib/observability/logger';
import { expireStaleReservations } from './inventory-service';

const SWEEP_INTERVAL_MS = 60_000;

declare global {
  // eslint-disable-next-line no-var
  var __reservationSweeper: ReturnType<typeof setInterval> | undefined;
}

/** Expires stale reservations without failing the caller; errors are logged. */
export async function sweepStaleReservations(
  pool?: Parameters<typeof expireStaleReservations>[0]
): Promise<void> {
  try {
    await expireStaleReservations(pool);
  } catch (err) {
    appLogger.warn('Reservation expiry sweep failed', {
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

/** Starts one background sweep per server process. */
export function startReservationSweeper(): void {
  if (globalThis.__reservationSweeper) return;
  globalThis.__reservationSweeper = setInterval(() => void sweepStaleReservations(), SWEEP_INTERVAL_MS);
  globalThis.__reservationSweeper.unref?.();
}
