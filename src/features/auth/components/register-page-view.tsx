'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/auth-context';
import { useI18n } from '@/lib/i18n';
import { RegisterSchema } from '@/domains/customer/schemas';
import { safeRedirectPath } from '@/lib/http/safe-redirect';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Notice } from '@/features/console/ui';
import { AuthShell } from './auth-shell';
import { PasswordField, PasswordRules } from './password-field';

const EMPTY = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  password: '',
  confirmPassword: '',
};

export function RegisterPageView(): React.JSX.Element {
  const router = useRouter();
  const redirectPath = safeRedirectPath(useSearchParams().get('redirect'));
  const { register, isAuthenticated } = useAuth();
  const { t } = useI18n();

  const [form, setForm] = React.useState(EMPTY);
  const [acceptTerms, setAcceptTerms] = React.useState(false);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (isAuthenticated) router.replace(redirectPath);
  }, [isAuthenticated, redirectPath, router]);

  const field = (key: keyof typeof EMPTY) => ({
    value: form[key],
    error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setErrors({});
    setServerError(null);

    const input = { ...form, phoneNumber: form.phoneNumber || undefined, acceptTerms };
    const validation = RegisterSchema.safeParse(input);
    if (!validation.success) {
      const next: Record<string, string> = {};
      for (const issue of validation.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      return;
    }

    setIsSubmitting(true);
    const result = await register(input);
    setIsSubmitting(false);
    if (!result.success) setServerError(result.error ?? 'Registration failed');
  };

  const loginHref =
    redirectPath === '/account' ? '/login' : `/login?redirect=${encodeURIComponent(redirectPath)}`;

  return (
    <AuthShell
      title={t('auth.registerTitle')}
      subtitle={t('auth.registerSubtitle')}
      footer={
        <>
          {t('auth.alreadyHaveAccount')}{' '}
          <Link href={loginHref} className="font-semibold text-primary hover:underline">
            {t('auth.signIn')}
          </Link>
        </>
      }
    >
      {serverError && <Notice tone="destructive">{serverError}</Notice>}
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="First name" autoComplete="given-name" required {...field('firstName')} />
          <Input label="Last name" autoComplete="family-name" required {...field('lastName')} />
        </div>
        <Input label={t('auth.email')} type="email" autoComplete="email" required {...field('email')} />
        <Input label="Phone (optional)" type="tel" autoComplete="tel" {...field('phoneNumber')} />
        <PasswordField
          label={t('auth.password')}
          autoComplete="new-password"
          required
          {...field('password')}
        />
        <PasswordRules password={form.password} />
        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          required
          {...field('confirmPassword')}
        />
        <div className="space-y-1">
          <Checkbox
            label="I agree to the Terms of Service and Privacy Policy"
            checked={acceptTerms}
            onCheckedChange={(v) => setAcceptTerms(v === true)}
          />
          <p className="ps-7 text-xs text-fg-muted">
            Read the{' '}
            <Link href="/terms" className="text-primary hover:underline">
              Terms
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="text-primary hover:underline">
              Privacy Policy
            </Link>
            .
          </p>
          {errors['acceptTerms'] && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors['acceptTerms']}
            </p>
          )}
        </div>
        <Button
          type="submit"
          variant="gold"
          size="xl"
          loading={isSubmitting}
          className="w-full"
          rightIcon={<ArrowRight className="size-4 rtl:rotate-180" />}
        >
          {t('auth.signUp')}
        </Button>
      </form>
    </AuthShell>
  );
}
