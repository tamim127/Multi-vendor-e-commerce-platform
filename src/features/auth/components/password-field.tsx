'use client';

import * as React from 'react';
import { Check, Eye, EyeOff } from 'lucide-react';
import { Input, type InputProps } from '@/components/ui/input/input';
import { evaluatePasswordStrength } from '@/domains/customer/utils/auth-security';
import { cn } from '@/lib/utils';

export function PasswordField(props: InputProps): React.JSX.Element {
  const [visible, setVisible] = React.useState(false);
  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      trailingIcon={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="flex size-8 cursor-pointer items-center justify-center rounded-full hover:text-primary"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
    />
  );
}

/** Live checklist matching the server's password rules. */
export function PasswordRules({ password }: { password: string }): React.JSX.Element {
  const s = evaluatePasswordStrength(password);
  const rules: Array<[boolean, string]> = [
    [s.hasMinLength, '8+ characters'],
    [s.hasUppercase, 'Upper case'],
    [s.hasLowercase, 'Lower case'],
    [s.hasNumber, 'Number'],
    [s.hasSpecial, 'Symbol'],
  ];
  const passed = rules.filter(([ok]) => ok).length;
  return (
    <div className="space-y-2">
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
        <div
          className={cn(
            'h-full origin-left rounded-full transition-transform duration-300 rtl:origin-right',
            passed === 5 ? 'bg-success' : passed >= 3 ? 'bg-warning' : 'bg-destructive'
          )}
          style={{ transform: `scaleX(${passed / 5})` }}
        />
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {rules.map(([ok, text]) => (
          <li key={text} className={cn('flex items-center gap-1', ok ? 'text-fg-primary' : 'text-fg-muted')}>
            <Check className={cn('size-3', ok ? 'text-success' : 'opacity-30')} aria-hidden="true" />
            {text}
            <span className="sr-only">{ok ? ' met' : ' not met'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
