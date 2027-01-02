'use client';

import * as React from 'react';
import { useAuth } from '@/features/auth';
import { PasswordField, PasswordRules } from '@/features/auth/components/password-field';
import { useI18n } from '@/lib/i18n';
import type { Locale } from '@/lib/i18n/types';
import { PasswordChangeSchema } from '@/domains/customer/schemas';
import { Button } from '@/components/ui/button/button';
import { Switch } from '@/components/ui/switch/switch';
import { toast } from '@/components/ui/toast/toast-store';
import { api, ApiError, errorMessage } from '@/features/console/api';
import { Notice, Panel, SelectField, useAction } from '@/features/console/ui';

const NOTIFICATIONS = [
  { key: 'orderUpdatesEmail', label: 'Order status updates via email' },
  { key: 'orderUpdatesSms', label: 'Order status updates via SMS' },
  { key: 'newsletterSubscribed', label: 'Newsletter and offers' },
] as const;

const EMPTY_PASSWORDS = { currentPassword: '', newPassword: '', confirmNewPassword: '' };

export function SettingsPageView(): React.JSX.Element {
  const { customer, updatePreferences, logoutAllDevices } = useAuth();
  const { locale, setLocale } = useI18n();
  const { pending, run } = useAction();

  const [form, setForm] = React.useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const savePreference = (key: string, value: unknown) =>
    run(key, () => updatePreferences({ [key]: value }), 'Preference saved');

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setPasswordError(null);
    const check = PasswordChangeSchema.safeParse(form);
    if (!check.success) {
      const next: Record<string, string> = {};
      for (const issue of check.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      return;
    }
    setSaving(true);
    try {
      // The response sets a new session and CSRF cookie; the next write reads it.
      await api('/api/auth/change-password', { method: 'POST', body: form });
      setForm(EMPTY_PASSWORDS);
      toast({ title: 'Password changed', description: 'Your other sessions were signed out.', variant: 'success' });
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length) setErrors(error.fields);
      else setPasswordError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const field = (key: keyof typeof EMPTY_PASSWORDS) => ({
    value: form[key],
    error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  return (
    <div className="space-y-6">
      <Panel title="Language">
        <SelectField
          label="Display language"
          value={locale}
          onChange={(value) => {
            setLocale(value as Locale);
            void savePreference('language', value);
          }}
          options={[
            { value: 'en', label: 'English' },
            { value: 'bn', label: 'বাংলা' },
            { value: 'ar', label: 'العربية' },
            { value: 'hi', label: 'हिन्दी' },
          ]}
          className="max-w-xs"
        />
      </Panel>

      <Panel
        title="Notifications"
        description="Your choices are saved to your account. This site does not send these messages yet."
      >
        <div className="space-y-4">
          {NOTIFICATIONS.map(({ key, label }) => (
            <Switch
              key={key}
              label={label}
              checked={Boolean(customer?.preferences?.[key])}
              disabled={pending === key}
              onCheckedChange={(v) => void savePreference(key, v)}
            />
          ))}
        </div>
      </Panel>

      <Panel title="Change password" description="Changing it signs you out everywhere else.">
        <form noValidate onSubmit={changePassword} className="max-w-md space-y-4">
          {passwordError && <Notice tone="destructive">{passwordError}</Notice>}
          <PasswordField label="Current password" autoComplete="current-password" {...field('currentPassword')} />
          <PasswordField label="New password" autoComplete="new-password" {...field('newPassword')} />
          <PasswordRules password={form.newPassword} />
          <PasswordField label="Confirm new password" autoComplete="new-password" {...field('confirmNewPassword')} />
          <Button type="submit" variant="gold" size="lg" loading={saving}>
            Update password
          </Button>
        </form>
      </Panel>

      <Panel title="Sessions" description="End every session, including this one.">
        <Button variant="destructive" size="lg" onClick={() => void logoutAllDevices()}>
          Sign out of all devices
        </Button>
      </Panel>
    </div>
  );
}
