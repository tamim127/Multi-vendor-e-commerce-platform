'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, BadgeCheck, RotateCcw, Sparkles, Store, Truck, Users } from 'lucide-react';
import { Reveal, Stagger } from '@/components/motion/reveal';
import { Magnetic } from '@/components/motion/magnetic';
import { Button } from '@/components/ui/button/button';
import { PlpProductItem } from '@/features/catalog-discovery/components/plp-product-item';
import type { Product } from '@/domains/catalog/types/product';
import { defaultMegaMenuCategories } from '@/config/navigation';
import { useAIAssistant } from '@/features/ai';
import { useI18n } from '@/lib/i18n';
import { MOCK_CATEGORIES } from '@/domains/catalog/fixtures/categories.fixture';

const COPY = {
  en: {
    eyebrow: 'Multi-store marketplace', title: 'Good things from independent stores', lead: 'Compare offers, fill one cart and check out once.',
    shop: 'Shop products', deals: 'See deals', categories: 'Shop by category', trending: 'Trending now', arrivals: 'New arrivals',
    discounted: 'On sale', stores: 'Stores', all: 'View all', split: 'One cart, one checkout', splitText: 'Items from several stores, tracked per package.',
    returns: '30-day returns', returnsText: 'Request a return online from delivery date.', approved: 'Approved stores', approvedText: 'Sellers are reviewed before they can list.',
    ask: 'Not sure what to pick?', askText: 'Describe what you need and the shopping assistant will suggest products.', askCta: 'Ask the assistant',
    sell: 'Sell on Aureon', products: 'products',
  },
  bn: {
    eyebrow: 'বহু-দোকান মার্কেটপ্লেস', title: 'স্বাধীন দোকানগুলোর ভালো পণ্য', lead: 'অফার তুলনা করুন, একটি কার্ট ভরুন এবং একবারে চেকআউট করুন।',
    shop: 'পণ্য দেখুন', deals: 'ডিল দেখুন', categories: 'ক্যাটাগরি অনুযায়ী কিনুন', trending: 'এখন জনপ্রিয়', arrivals: 'নতুন পণ্য',
    discounted: 'ছাড়ে', stores: 'দোকান', all: 'সব দেখুন', split: 'একটি কার্ট, একটি চেকআউট', splitText: 'একাধিক দোকানের পণ্য, প্রতিটি প্যাকেজ আলাদা ট্র্যাকিং।',
    returns: '৩০ দিনের রিটার্ন', returnsText: 'ডেলিভারির পর অনলাইনে রিটার্ন অনুরোধ করুন।', approved: 'অনুমোদিত দোকান', approvedText: 'তালিকাভুক্তির আগে বিক্রেতা যাচাই করা হয়।',
    ask: 'কী নেবেন ঠিক করতে পারছেন না?', askText: 'আপনার প্রয়োজন লিখুন, সহকারী পণ্য সাজেস্ট করবে।', askCta: 'সহকারীকে জিজ্ঞাসা করুন',
    sell: 'Aureon-এ বিক্রি করুন', products: 'পণ্য',
  },
  ar: {
    eyebrow: 'سوق متعدد المتاجر', title: 'منتجات جيدة من متاجر مستقلة', lead: 'قارن العروض واملأ سلة واحدة وادفع مرة واحدة.',
    shop: 'تسوق المنتجات', deals: 'العروض', categories: 'تسوق حسب الفئة', trending: 'الرائج الآن', arrivals: 'وصل حديثاً',
    discounted: 'تخفيضات', stores: 'المتاجر', all: 'عرض الكل', split: 'سلة واحدة ودفع واحد', splitText: 'منتجات من عدة متاجر مع تتبع لكل طرد.',
    returns: 'إرجاع خلال 30 يوماً', returnsText: 'اطلب الإرجاع عبر الإنترنت من تاريخ التسليم.', approved: 'متاجر معتمدة', approvedText: 'تتم مراجعة البائعين قبل عرض منتجاتهم.',
    ask: 'لست متأكداً ماذا تختار؟', askText: 'صف ما تحتاجه وسيقترح المساعد منتجات.', askCta: 'اسأل المساعد',
    sell: 'بع على Aureon', products: 'منتج',
  },
  hi: {
    eyebrow: 'बहु-स्टोर मार्केटप्लेस', title: 'स्वतंत्र स्टोर से अच्छी चीज़ें', lead: 'ऑफ़र की तुलना करें, एक कार्ट भरें और एक बार चेकआउट करें।',
    shop: 'उत्पाद देखें', deals: 'डील देखें', categories: 'श्रेणी से खरीदें', trending: 'अभी ट्रेंडिंग', arrivals: 'नए उत्पाद',
    discounted: 'छूट पर', stores: 'स्टोर', all: 'सभी देखें', split: 'एक कार्ट, एक चेकआउट', splitText: 'कई स्टोर के आइटम, हर पैकेज की अलग ट्रैकिंग।',
    returns: '30 दिन में रिटर्न', returnsText: 'डिलीवरी के बाद ऑनलाइन रिटर्न का अनुरोध करें।', approved: 'स्वीकृत स्टोर', approvedText: 'सूचीबद्ध करने से पहले विक्रेताओं की जाँच होती है।',
    ask: 'क्या चुनें, तय नहीं?', askText: 'अपनी ज़रूरत बताएँ, सहायक उत्पाद सुझाएगा।', askCta: 'सहायक से पूछें',
    sell: 'Aureon पर बेचें', products: 'उत्पाद',
  },
} as const;

export interface HomeViewProps {
  trending: Product[];
  arrivals: Product[];
  deals: Product[];
  stores: { id: string; slug: string; name: string; productCount: number }[];
}

function SectionTitle({ title, href, all }: { title: string; href: string; all: string }): React.JSX.Element {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2 className="font-serif text-2xl font-semibold text-fg-primary md:text-3xl">{title}</h2>
      <Link href={href} className="group flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">
        {all}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180" />
      </Link>
    </div>
  );
}

function ProductRail({ products }: { products: Product[] }): React.JSX.Element {
  return (
    <Stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {products.map((p) => (
        <PlpProductItem key={p.id} product={p} />
      ))}
    </Stagger>
  );
}

export function HomeView({ trending, arrivals, deals, stores }: HomeViewProps): React.JSX.Element {
  const { locale } = useI18n();
  const c = COPY[locale as keyof typeof COPY] ?? COPY.en;
  const { toggleOpen } = useAIAssistant();
  const reduce = useReducedMotion();
  const featured = (trending.length ? trending : arrivals).filter((p) => p.media[0]?.url).slice(0, 2);
  const perks = [
    { icon: Truck, title: c.split, text: c.splitText },
    { icon: RotateCcw, title: c.returns, text: c.returnsText },
    { icon: BadgeCheck, title: c.approved, text: c.approvedText },
  ];
  const rails = [
    { title: c.trending, href: '/trending', items: trending },
    { title: c.discounted, href: '/deals', items: deals },
    { title: c.arrivals, href: '/new-arrivals', items: arrivals },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-6 sm:px-6 md:space-y-20 lg:px-8">
      <section className="dark relative overflow-hidden rounded-[2rem] bg-canvas px-6 py-12 text-fg-primary sm:px-12 md:py-16">
        <div className="bg-aurora pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative grid items-center gap-10 md:grid-cols-2">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <span className="text-overline text-primary">{c.eyebrow}</span>
            <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight md:text-6xl">{c.title}</h1>
            <p className="max-w-md text-base text-fg-secondary">{c.lead}</p>
            <div className="flex flex-wrap gap-3">
              <Magnetic>
                <Button asChild variant="gold" size="lg">
                  <Link href="/products">{c.shop}</Link>
                </Button>
              </Magnetic>
              <Button asChild variant="secondary" size="lg">
                <Link href="/deals">{c.deals}</Link>
              </Button>
            </div>
          </motion.div>
          {featured.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              {featured.map((p, i) => (
                <motion.div
                  key={p.id}
                  initial={reduce ? false : { opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: i ? 24 : 0 }}
                  transition={{ duration: 0.7, delay: 0.15 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
                >
                  <Link href={`/products/${p.slug}`} className="group block overflow-hidden rounded-3xl border border-border-default bg-surface">
                    <div className="relative aspect-[3/4]">
                      <Image
                        src={p.media[0]!.url}
                        alt={p.title[locale] ?? p.title.en}
                        fill
                        priority
                        sizes="(max-width: 768px) 45vw, 280px"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <span className="line-clamp-1 p-3 text-xs font-semibold">{p.title[locale] ?? p.title.en}</span>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      <Stagger className="grid gap-4 md:grid-cols-3">
        {perks.map(({ icon: Icon, title, text }) => (
          <div key={title} className="surface-card flex gap-3 p-5">
            <Icon className="size-6 shrink-0 text-primary" />
            <div>
              <h2 className="text-sm font-semibold text-fg-primary">{title}</h2>
              <p className="text-xs text-fg-muted">{text}</p>
            </div>
          </div>
        ))}
      </Stagger>

      <section>
        <SectionTitle title={c.categories} href="/categories" all={c.all} />
        <Stagger className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {defaultMegaMenuCategories.map((cat) => (
            <Link
              key={cat.id}
              href={cat.href}
              className="surface-card flex items-center justify-between gap-2 p-5 text-sm font-semibold text-fg-primary transition-all hover:-translate-y-1 hover:border-accent hover:shadow-lg"
            >
              {MOCK_CATEGORIES.find((m) => m.slug === cat.id)?.name[locale] ?? cat.label}
              <ArrowRight className="size-4 text-primary rtl:rotate-180" />
            </Link>
          ))}
        </Stagger>
      </section>

      {rails.map(
        (rail) =>
          rail.items.length > 0 && (
            <section key={rail.href}>
              <SectionTitle title={rail.title} href={rail.href} all={c.all} />
              <ProductRail products={rail.items} />
            </section>
          )
      )}

      {stores.length > 0 && (
        <section>
          <SectionTitle title={c.stores} href="/stores" all={c.all} />
          <Stagger className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {stores.map((s) => (
              <Link key={s.id} href={`/store/${s.slug}`} className="surface-card flex flex-col gap-2 p-5 transition-all hover:-translate-y-1 hover:border-accent">
                <Store className="size-5 text-primary" />
                <span className="text-sm font-semibold text-fg-primary">{s.name}</span>
                <span className="text-xs text-fg-muted">{s.productCount} {c.products}</span>
              </Link>
            ))}
          </Stagger>
        </section>
      )}

      <Reveal>
        <section className="surface-card flex flex-col items-start gap-4 p-8 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-xl font-semibold text-fg-primary">
              <Sparkles className="size-5 text-primary" /> {c.ask}
            </h2>
            <p className="text-sm text-fg-muted">{c.askText}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => toggleOpen()}>{c.askCta}</Button>
            <Button asChild variant="secondary">
              <Link href="/seller/register">
                <Users className="size-4" /> {c.sell}
              </Link>
            </Button>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
