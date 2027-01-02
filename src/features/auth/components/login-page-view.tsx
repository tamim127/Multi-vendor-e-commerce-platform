'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Mail } from 'lucide-react';
import { useAuth } from '../context/auth-context';
import { useI18n } from '@/lib/i18n';
import { LoginSchema } from '@/domains/customer/schemas';
import { safeRedirectPath } from '@/lib/http/safe-redirect';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Notice } from '@/features/console/ui';
import { AuthShell } from './auth-shell';
import { PasswordField } from './password-field';

export function LoginPageView(): React.JSX.Element {
  const router = useRouter();
  const redirectPath = safeRedirectPath(useSearchParams().get('redirect'));
  const { login, isAuthenticated } = useAuth();
  const { t } = useI18n();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [rememberMe, setRememberMe] = React.useState(true);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (isAuthenticated) router.replace(redirectPath);
  }, [isAuthenticated, redirectPath, router]);

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setErrors({});
    setServerError(null);

    const validation = LoginSchema.safeParse({ email, password, rememberMe });
    if (!validation.success) {
      const next: Record<string, string> = {};
      for (const issue of validation.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      return;
    }

    setIsSubmitting(true);
    const result = await login({ email, password, rememberMe });
    setIsSubmitting(false);
    if (!result.success) setServerError(result.error ?? 'Invalid email or password');
  };

  const registerHref =
    redirectPath === '/account'
      ? '/register'
      : `/register?redirect=${encodeURIComponent(redirectPath)}`;

  return (
    <AuthShell
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      footer={
        <>
          {t('auth.dontHaveAccount')}{' '}
          <Link href={registerHref} className="font-semibold text-primary hover:underline">
            {t('auth.signUp')}
          </Link>
        </>
      }
    >
      {serverError && <Notice tone="destructive">{serverError}</Notice>}
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          error={errors['email']}
          leadingIcon={<Mail className="size-4" />}
        />
        <PasswordField
          label={t('auth.password')}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors['password']}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Checkbox
            label={t('auth.rememberMe')}
            checked={rememberMe}
            onCheckedChange={(v) => setRememberMe(v === true)}
          />
          <Link href="/forgot-password" className="text-sm font-semibold text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button
          type="submit"
          variant="gold"
          size="xl"
          loading={isSubmitting}
          className="w-full"
          rightIcon={<ArrowRight className="size-4 rtl:rotate-180" />}
        >
          {t('auth.signIn')}
        </Button>
      </form>
    </AuthShell>
  );
}
