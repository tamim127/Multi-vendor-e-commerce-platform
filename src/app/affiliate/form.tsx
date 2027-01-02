'use client';

import * as React from 'react';
import { PublicForm } from '@/components/forms/public-form';

export function AffiliateForm(): React.JSX.Element {
  return (
    <PublicForm
      endpoint="/api/affiliate"
      submitLabel="Apply"
      fields={[{"name":"name","label":"Name","required":true},{"name":"email","label":"Email","type":"email","required":true},{"name":"website","label":"Website (optional)","type":"url"},{"name":"audience","label":"Your audience","type":"textarea","required":true,"minLength":10,"maxLength":2000}]}
      success={() => 'Your application has been received.'}
    />
  );
}
