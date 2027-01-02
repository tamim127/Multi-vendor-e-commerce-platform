'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Mail } from 'lucide-react';
import { useAuth } from '../context/auth-context';
import { passwordValidator } from '@/domains/customer/schemas/auth.schema';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { api, errorMessage } from '@/features/console/api';
import { Notice } from '@/features/console/ui';
import { AuthShell } from './auth-shell';
import { PasswordField, PasswordRules } from './password-field';

const backToLogin = (
  <Link href="/login" className="font-semibold text-primary hover:underline">
    Back to sign in
  </Link>
);

function useSubmit() {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const submit = async (task: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, submit };
}

export function ForgotPasswordView(): React.JSX.Element {
  const [email, setEmail] = React.useState('');
  const [message, setMessage] = React.useState<string | null>(null);
  const { busy, error, submit } = useSubmit();

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your account email. If it matches an account, we will process reset instructions."
      footer={backToLogin}
    >
      {error && <Notice tone="destructive">{error}</Notice>}
      {message ? (
        <>
          <Notice tone="success">{message}</Notice>
          <Button asChild variant="gold" size="xl" className="w-full">
            <Link href="/reset-password">I have a reset code</Link>
          </Button>
        </>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(async () => {
              const data = await api<{ message: string }>('/api/auth/forgot-password', {
                method: 'POST',
                body: { email: email.trim() },
              });
              setMessage(data.message);
            });
          }}
        >
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leadingIcon={<Mail className="size-4" />}
          />
          <Button type="submit" variant="gold" size="xl" loading={busy} className="w-full">
            Send reset instructions
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordView(): React.JSX.Element {
  const linkToken = useSearchParams().get('token') ?? '';
  const [token, setToken] = React.useState(linkToken);
  const [password, setPassword] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [done, setDone] = React.useState(false);
  const { busy, error, setError, submit } = useSubmit();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = passwordValidator.safeParse(password);
    if (!check.success) return setError(check.error.issues[0]!.message);
    if (password !== confirm) return setError('Passwords do not match.');
    void submit(async () => {
      await api('/api/auth/reset-password', {
        method: 'POST',
        body: { token: token.trim(), newPassword: password },
      });
      setDone(true);
    });
  };

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Paste the reset code from your email. It works once and expires after an hour."
      footer={backToLogin}
    >
      {error && <Notice tone="destructive">{error}</Notice>}
      {done ? (
        <>
          <Notice tone="success">Password updated. Every signed-in device has been signed out.</Notice>
          <Button asChild variant="gold" size="xl" className="w-full">
            <Link href="/login">Sign in</Link>
          </Button>
        </>
      ) : (
        <form className="space-y-4" onSubmit={onSubmit}>
          <Input label="Reset code" required value={token} onChange={(e) => setToken(e.target.value)} />
          <PasswordField
            label="New password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordRules password={password} />
          <PasswordField
            label="Confirm new password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          <Button type="submit" variant="gold" size="xl" loading={busy} className="w-full">
            Update password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export function VerifyEmailView(): React.JSX.Element {
  const linkToken = useSearchParams().get('token') ?? '';
  const [token, setToken] = React.useState(linkToken);
  const [done, setDone] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const { customer, isAuthenticated, refreshSession } = useAuth();
  const verify = useSubmit();
  const resend = useSubmit();
  const verified = done || Boolean(customer?.emailVerified);

  return (
    <AuthShell
      title="Verify your email"
      subtitle="Enter the verification code we issued for your address. Codes expire after 24 hours."
      footer={
        <Link href="/account" className="font-semibold text-primary hover:underline">
          Go to my account
        </Link>
      }
    >
      {verify.error && <Notice tone="destructive">{verify.error}</Notice>}
      {resend.error && <Notice tone="destructive">{resend.error}</Notice>}
      {notice && <Notice>{notice}</Notice>}
      {verified ? (
        <Notice tone="success">Your email address is verified.</Notice>
      ) : (
        <>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void verify.submit(async () => {
                await api('/api/auth/verify-email', { method: 'POST', body: { token: token.trim() } });
                setDone(true);
                await refreshSession();
              });
            }}
          >
            <Input label="Verification code" required value={token} onChange={(e) => setToken(e.target.value)} />
            <Button type="submit" variant="gold" size="xl" loading={verify.busy} className="w-full">
              Verify email
            </Button>
          </form>
          {isAuthenticated ? (
            <Button
              variant="tertiary"
              size="lg"
              className="w-full"
              loading={resend.busy}
              onClick={() =>
                void resend.submit(async () => {
                  const data = await api<{ emailDelivery?: { delivered: boolean } }>(
                    '/api/auth/verify-email',
                    { method: 'POST', body: { resend: true } }
                  );
                  setNotice(
                    data.emailDelivery?.delivered
                      ? 'A new code has been emailed to you.'
                      : 'A new code was created, but this site could not send the email. Contact support.'
                  );
                })
              }
            >
              Send a new code
            </Button>
          ) : (
            <p className="text-center text-sm text-fg-muted">
              <Link href="/login?redirect=/verify-email" className="text-primary hover:underline">
                Sign in
              </Link>{' '}
              to request a new code.
            </p>
          )}
        </>
      )}
    </AuthShell>
  );
}
