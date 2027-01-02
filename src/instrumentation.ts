export async function register(): Promise<void> {
  if (process.env['NEXT_RUNTIME'] === 'nodejs') {
    const { startReservationSweeper } = await import('@/server/commerce/reservation-sweeper');
    startReservationSweeper();
  }
}
