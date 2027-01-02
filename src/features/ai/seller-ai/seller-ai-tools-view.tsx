'use client';

import * as React from 'react';
import { Copy, Sparkles } from 'lucide-react';
import type {
  ListingQualityScore,
  ProductDescriptionDraft,
  ProductTitleSuggestion,
  SeoMetadataSuggestion,
} from '@/domains/ai/types/seller-ai';
import { Button } from '@/components/ui/button/button';
import { Input } from '@/components/ui/input/input';
import { EmptyState, SkeletonTable } from '@/components/ui/page/page';
import { Textarea } from '@/components/ui/textarea/textarea';
import { toast } from '@/components/ui/toast/toast-store';
import { api, errorMessage } from '@/features/console/api';
import { Notice, Panel } from '@/features/console/ui';

interface Result {
  titleSuggestions: ProductTitleSuggestion[];
  descriptionDraft: ProductDescriptionDraft;
  seo: SeoMetadataSuggestion;
  quality: ListingQualityScore;
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast({ title: 'Copied', variant: 'success' });
  } catch {
    toast({ title: 'Could not copy', description: 'Select the text and copy it yourself.', variant: 'error' });
  }
}

const CopyButton = ({ text, label }: { text: string; label: string }) => (
  <Button variant="tertiary" size="lg" aria-label={`Copy ${label}`} onClick={() => void copy(text)} leftIcon={<Copy className="size-4" />}>
    Copy
  </Button>
);

export function SellerAiToolsView(): React.JSX.Element {
  const [form, setForm] = React.useState({
    productTitle: '',
    brandName: '',
    category: '',
    rawNotes: '',
    targetAudience: '',
  });
  const [result, setResult] = React.useState<Result | null>(null);
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const generate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.productTitle.trim() && !form.rawNotes.trim()) {
      setError('Enter a product name or some notes first.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await api<Result>('/api/ai/seller', { method: 'POST', body: form });
      setResult(data);
      setTitle(data.titleSuggestions[0]?.title ?? '');
      setDescription(data.descriptionDraft.shortDescription);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="sr-only">Seller AI Optimization Studio</h2>
      <Notice>
        <strong>Editorial Control.</strong> Drafts are suggestions. Nothing is saved or published; check
        the facts, then copy what you want into a listing. Without a live AI provider, the output is sample text.
      </Notice>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Your product">
          <form onSubmit={generate} className="space-y-4">
            <Input label="Working Product Name" maxLength={200} value={form.productTitle} onChange={set('productTitle')} />
            <Input label="Brand" maxLength={100} value={form.brandName} onChange={set('brandName')} />
            <Input label="Category" maxLength={200} value={form.category} onChange={set('category')} />
            <Textarea label="Notes and specifications" maxLength={2000} value={form.rawNotes} onChange={set('rawNotes')} />
            <Input label="Target audience" maxLength={200} value={form.targetAudience} onChange={set('targetAudience')} />
            <Button type="submit" variant="gold" size="xl" className="w-full" loading={loading} leftIcon={<Sparkles className="size-4" />}>
              Generate AI Listing Assets
            </Button>
          </form>
        </Panel>

        <div className="min-w-0 space-y-6" aria-live="polite">
          {error && <Notice tone="destructive">{error}</Notice>}
          {loading && <SkeletonTable rows={5} />}
          {!loading && !result && !error && (
            <EmptyState icon={Sparkles} title="No draft yet" description="Fill in the form to generate titles, a description and search terms." />
          )}
          {!loading && result && (
            <>
              <Panel title="Title" actions={<CopyButton text={title} label="title" />}>
                <Input aria-label="Draft title" value={title} onChange={(e) => setTitle(e.target.value)} />
                <div className="mt-3 flex flex-col gap-2">
                  {result.titleSuggestions.map((s) => (
                    <button
                      key={s.title}
                      type="button"
                      aria-pressed={s.title === title}
                      onClick={() => setTitle(s.title)}
                      className="min-h-11 cursor-pointer rounded-lg border border-border-subtle px-3 py-2 text-start text-sm hover:bg-surface-muted aria-pressed:border-accent aria-pressed:bg-accent/15"
                    >
                      {s.title}
                    </button>
                  ))}
                </div>
              </Panel>
              <Panel title="Description" actions={<CopyButton text={[description, ...result.descriptionDraft.bulletPoints.map((b) => `- ${b}`)].join('\n')} label="description" />}>
                <Textarea aria-label="Draft description" value={description} onChange={(e) => setDescription(e.target.value)} />
                <ul className="mt-3 list-disc space-y-1 ps-5 text-sm text-fg-secondary">
                  {result.descriptionDraft.bulletPoints.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </Panel>
              <Panel title="Search metadata" actions={<CopyButton text={`${result.seo.metaTitle}\n${result.seo.metaDescription}`} label="metadata" />}>
                <p className="font-semibold">{result.seo.metaTitle}</p>
                <p className="mt-1 text-sm text-fg-secondary">{result.seo.metaDescription}</p>
                <p className="mt-2 text-xs text-fg-muted">
                  Keywords: {[...result.seo.primaryKeywords, ...result.seo.secondaryKeywords].join(', ')}
                </p>
              </Panel>
              <Panel title={`Listing quality: ${result.quality.overallScore}/100`}>
                <ul className="space-y-2 text-sm">
                  {result.quality.suggestions.map((s) => (
                    <li key={s.message} className="flex gap-2">
                      <span className="font-semibold capitalize">{s.category}:</span>
                      <span className="text-fg-secondary">{s.message}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
