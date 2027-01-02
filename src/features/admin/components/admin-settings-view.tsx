'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { Switch } from '@/components/ui/switch/switch';
import { toast } from '@/components/ui/toast/toast-store';
import { api, errorMessage, useApi } from '@/features/console/api';
import { Notice, Panel, QueryView, SelectField } from '@/features/console/ui';

interface Settings {
  marketplace_name: string;
  support_email: string;
  default_currency: string;
  platform_commission_bps: number;
  maintenance_mode: boolean;
  allow_seller_registrations: boolean;
  require_product_moderation: boolean;
}

function SettingsForm({ settings, reload }: { settings: Settings; reload: () => Promise<void> }) {
  const [form, setForm] = React.useState({
    marketplaceName: settings.marketplace_name,
    supportEmail: settings.support_email,
    defaultCurrency: settings.default_currency,
    commission: String(settings.platform_commission_bps / 100),
    maintenanceMode: settings.maintenance_mode,
    allowSellerRegistrations: settings.allow_seller_registrations,
    requireProductModeration: settings.require_product_moderation,
  });
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const { commission, ...rest } = form;
      await api('/api/admin/settings', {
        method: 'PATCH',
        body: { ...rest, platformCommissionBps: Math.round(Number(commission) * 100) },
      });
      toast({ title: 'Settings saved', variant: 'success' });
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggle = (key: 'maintenanceMode' | 'allowSellerRegistrations' | 'requireProductModeration', label: string, description: string) => (
    <Switch label={label} description={description} checked={form[key]} onCheckedChange={(v) => setForm((f) => ({ ...f, [key]: v }))} />
  );

  return (
    <form onSubmit={submit} className="space-y-6">
      {error && <Notice tone="destructive">{error}</Notice>}
      <Panel title="Marketplace">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Marketplace name" required value={form.marketplaceName} onChange={(e) => setForm((f) => ({ ...f, marketplaceName: e.target.value }))} />
          <Input label="Support email" type="email" required value={form.supportEmail} onChange={(e) => setForm((f) => ({ ...f, supportEmail: e.target.value }))} />
          <SelectField
            label="Default currency"
            value={form.defaultCurrency}
            onChange={(v) => setForm((f) => ({ ...f, defaultCurrency: v }))}
            options={['USD', 'EUR', 'GBP', 'BDT', 'AED', 'SAR'].map((c) => ({ value: c, label: c }))}
          />
          <Input label="Commission (%)" type="number" min="0" max="50" step="0.01" required value={form.commission} onChange={(e) => setForm((f) => ({ ...f, commission: e.target.value }))} />
        </div>
      </Panel>
      <Panel title="Rules">
        <div className="space-y-4">
          {toggle('allowSellerRegistrations', 'Accept seller applications', 'When off, new applications are refused.')}
          {toggle('requireProductModeration', 'Require product moderation', 'New products wait for approval.')}
          {toggle('maintenanceMode', 'Maintenance mode', 'New orders cannot be placed while this is on.')}
        </div>
      </Panel>
      <Button type="submit" variant="gold" size="xl" loading={saving}>
        Save settings
      </Button>
    </form>
  );
}

export function AdminSettingsView(): React.JSX.Element {
  const query = useApi<Settings>('/api/admin/settings');
  return <QueryView query={query}>{(s) => <SettingsForm settings={s} reload={query.reload} />}</QueryView>;
}
