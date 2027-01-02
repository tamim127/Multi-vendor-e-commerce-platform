'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle, Star } from 'lucide-react';
import type { ProductRatingSummary } from '@/domains/catalog/types/product';
import type { DemoReview } from '../types';
import { inputClass, postJson, type ApiFailure } from '@/components/forms/public-form';
import { Rating } from '@/components/ui/rating/rating';
import { Button } from '@/components/ui/button/button';
import { useI18n } from '@/lib/i18n';

export interface PdpReviewsSectionProps {
  productId: string;
  ratingSummary: ProductRatingSummary;
  reviews: DemoReview[];
}

interface ReviewRow {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  content: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

interface ReviewsResponse {
  reviews: ReviewRow[];
  viewer: { canReview: boolean; ownReview: unknown } | null;
}

export function PdpReviewsSection({
  productId,
  ratingSummary,
  reviews,
}: PdpReviewsSectionProps): React.JSX.Element {
  const { t, locale } = useI18n();
  const [live, setLive] = React.useState<ReviewsResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/reviews?productId=${encodeURIComponent(productId)}&limit=20`);
      const json = await res.json();
      if (json?.success) setLive(json.data);
    } catch {
      // Keep the server-rendered reviews.
    }
  }, [productId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const list: ReviewRow[] =
    live?.reviews ??
    reviews.map((r) => ({ ...r, content: r.comment, isVerifiedPurchase: r.isVerifiedBuyer }));

  const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    try {
      await postJson('/api/reviews', {
        productId,
        rating: Number(form.get('rating')),
        title: String(form.get('title')).trim(),
        comment: String(form.get('comment')).trim(),
      });
      setNotice('Thanks. Your review has been submitted.');
      await load();
    } catch (e) {
      setError((e as ApiFailure).message);
    }
  };

  return (
    <div className="flex flex-col gap-8 py-2">
      <div className="surface-card grid grid-cols-1 gap-6 p-5 md:grid-cols-3">
        <div className="flex flex-col items-center justify-center gap-2 text-center md:border-e md:border-border-default md:pe-6">
          <span className="text-4xl font-extrabold text-fg-primary sm:text-5xl">
            {ratingSummary.average.toFixed(1)}
          </span>
          <Rating value={ratingSummary.average} showValue={false} size="md" />
          <span className="text-xs font-medium text-fg-muted">
            {t('pdp.ratingCount', { count: ratingSummary.count })}
          </span>
        </div>
        <div className="flex flex-col justify-center gap-2 md:col-span-2">
          {([5, 4, 3, 2, 1] as const).map((stars) => {
            const count = ratingSummary.distribution[stars] ?? 0;
            const percentage =
              ratingSummary.count > 0 ? Math.round((count / ratingSummary.count) * 100) : 0;
            return (
              <div key={stars} className="flex items-center gap-3 text-xs">
                <span className="flex w-12 items-center gap-1 font-medium text-fg-muted">
                  {stars} <Star className="size-3 fill-current text-primary" />
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${percentage}%` }} />
                </div>
                <span className="w-10 text-end font-mono tabular-nums text-fg-muted">{percentage}%</span>
              </div>
            );
          })}
        </div>
      </div>

      {notice && <p role="status" className="surface-card p-4 text-sm text-fg-primary">{notice}</p>}

      {!notice && live?.viewer?.canReview && !live.viewer.ownReview && (
        <form onSubmit={submit} className="surface-card space-y-3 p-5">
          <h4 className="text-base font-bold text-fg-primary">{t('pdp.writeReview')}</h4>
          <select name="rating" aria-label="Rating" defaultValue="5" className={inputClass}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>{n} / 5</option>
            ))}
          </select>
          <input name="title" aria-label="Review title" placeholder="Title" required minLength={3} maxLength={255} className={inputClass} />
          <textarea name="comment" aria-label="Review" placeholder="What did you think?" required minLength={10} maxLength={4000} rows={4} className={inputClass} />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit">Submit review</Button>
        </form>
      )}

      {!live?.viewer && (
        <p className="text-sm text-fg-muted">
          <Link href="/login" className="font-semibold text-primary underline">Sign in</Link> to review
          products you have received.
        </p>
      )}

      <div className="flex flex-col gap-4">
        <h4 className="text-base font-bold text-fg-primary">
          {t('pdp.tabReviews')} ({list.length})
        </h4>
        {list.length === 0 ? (
          <div className="surface-card p-8 text-center text-sm text-fg-muted">{t('pdp.noReviews')}</div>
        ) : (
          list.map((rev) => (
            <div key={rev.id} className="surface-card flex flex-col gap-2.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-fg-primary">{rev.authorName}</span>
                  {rev.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 rounded-sm bg-success/10 px-1.5 py-0.5 text-2xs font-medium text-success">
                      <CheckCircle className="size-3" />
                      Verified Buyer
                    </span>
                  )}
                </div>
                <time className="text-xs text-fg-muted">
                  {new Date(rev.createdAt).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' })}
                </time>
              </div>
              <div className="flex items-center gap-2">
                <Rating value={rev.rating} showValue={false} size="sm" />
                <span className="text-sm font-bold text-fg-primary">{rev.title}</span>
              </div>
              <p className="text-sm leading-relaxed text-fg-secondary">{rev.content}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
