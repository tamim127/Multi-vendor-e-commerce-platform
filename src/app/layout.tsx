import type { Metadata, Viewport } from 'next';
import '../styles/globals.css';
import { fontVariablesClass } from '../styles/typography';
import { ThemeProvider, themeInitScript } from '../lib/theme';
import { I18nProvider, i18nInitScript } from '../lib/i18n';
import { QueryProvider } from '../lib/query';
import { MotionProvider } from '@/components/motion/motion-provider';
import { Toaster } from '@/components/ui/toast/toaster';
import { AuthProvider } from '@/features/auth';
import { WishlistProvider } from '@/features/wishlist';
import { RecentlyViewedProvider } from '@/features/recently-viewed';
import { CartProvider } from '@/features/cart';
import { SellerProvider } from '@/features/seller';
import { AdminProvider } from '@/features/admin';
import { AIAssistantProvider, AIAssistantWidget, AIAssistantModal } from '@/features/ai';

export const metadata: Metadata = {
  metadataBase: new URL(process.env['NEXT_PUBLIC_APP_URL'] || 'http://localhost:3000'),
  title: 'Aureon Marketplace',
  description: 'Shop verified independent merchants on Aureon, a multi-vendor marketplace.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbfaf8' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0a0c' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.JSX.Element {
  return (
    <html lang="en" className={fontVariablesClass} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: i18nInitScript }} />
      </head>
      <body>
        <ThemeProvider defaultTheme="light">
          <I18nProvider>
            <QueryProvider>
              <AuthProvider>
                <WishlistProvider>
                  <RecentlyViewedProvider>
                    <CartProvider>
                      <SellerProvider>
                        <AdminProvider>
                          <AIAssistantProvider>
                            <MotionProvider>
                              {children}
                              <AIAssistantWidget />
                              <AIAssistantModal />
                              <Toaster />
                            </MotionProvider>
                          </AIAssistantProvider>
                        </AdminProvider>
                      </SellerProvider>
                    </CartProvider>
                  </RecentlyViewedProvider>
                </WishlistProvider>
              </AuthProvider>
            </QueryProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
