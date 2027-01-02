import { execFileSync } from 'node:child_process';

/** Creates (or resets) the administrator the flow tests sign in with. */
export default function globalSetup(): void {
  execFileSync(
    process.execPath,
    [
      'scripts/create-admin.mjs',
      '--email', process.env['E2E_ADMIN_EMAIL']!,
      '--first', 'E2E',
      '--last', 'Admin',
      '--promote',
    ],
    {
      stdio: 'inherit',
      env: { ...process.env, ADMIN_PASSWORD: process.env['E2E_ADMIN_PASSWORD']! },
    }
  );
}
