'use client';

import * as React from 'react';
import { PageHeader, type Crumb } from '@/components/ui/page/page';
import { MOCK_CATEGORIES } from '@/domains/catalog/fixtures/categories.fixture';
import type { CatalogQueryParams } from '@/domains/catalog/types/query';
import { getCategoryBreadcrumbs } from '@/domains/catalog/utils/tree';
import { useI18n } from '@/lib/i18n';

export interface PlpHeaderProps {
  params: CatalogQueryParams;
  heading?: { title: string; description?: string };
}

export function PlpHeader({ params, heading }: PlpHeaderProps): React.JSX.Element {
  const { locale, t } = useI18n();

  const category = MOCK_CATEGORIES.find(
    (c) => c.slug === params.categorySlug || c.id === params.categoryId
  );
  const trail = category ? getCategoryBreadcrumbs(category.id, MOCK_CATEGORIES) : [];

  const title = params.query?.trim()
    ? t('plp.searchResultsFor', { query: params.query })
    : (heading?.title ??
      (category ? (category.name[locale] ?? category.name.en) : t('plp.title')));

  const description =
    heading?.description ??
    (category
      ? (category.description?.[locale] ?? category.description?.en)
      : t('plp.subtitle'));

  const breadcrumbs: Crumb[] = [
    { label: t('common.home'), href: '/' },
    { label: t('plp.products'), href: trail.length || heading ? '/products' : undefined },
    ...trail.map((c, i) => ({
      label: c.name[locale] ?? c.name.en,
      href: i === trail.length - 1 ? undefined : `/categories/${c.slug}`,
    })),
    ...(heading && !category ? [{ label: heading.title }] : []),
  ];

  return <PageHeader title={title} description={description} breadcrumbs={breadcrumbs} />;
}
