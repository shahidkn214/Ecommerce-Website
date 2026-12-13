import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Inter } from 'next/font/google';
import './globals.css';
import { BRAND_CONFIG, getProductionSiteUrl } from '@/lib/constants';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { getNavCategories } from '@/lib/data/navCategories';
import { getPublicStoreSettings } from '@/lib/data/storeSettings';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicStoreSettings();
  const logoUrl = settings.storeLogoUrl || '/images/brand-icon.png';
  const siteUrl = getProductionSiteUrl();

  return {
    title: {
      default: `${settings.storeName} | ${BRAND_CONFIG.tagline}`,
      template: `%s | ${settings.storeName}`,
    },
    description: settings.storeDescription || BRAND_CONFIG.description,
    metadataBase: new URL(siteUrl),
    alternates: {
      canonical: `${siteUrl}/`,
    },
    icons: {
      icon: [{ url: logoUrl, type: 'image/png' }],
      shortcut: logoUrl,
      apple: logoUrl,
    },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url: siteUrl,
      title: settings.storeName,
      description: settings.storeDescription || BRAND_CONFIG.description,
      siteName: settings.storeName,
    },
  };
}

export const viewport: Viewport = {
  themeColor: '#0A0A0A',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [navCategories, storeSettings] = await Promise.all([
    getNavCategories(),
    getPublicStoreSettings(),
  ]);

  return (
    <html lang="en" className={`${cormorant.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#f7f7f7] text-[#3e454c] antialiased">
        <StorefrontShell navCategories={navCategories} storeSettings={storeSettings}>
          {children}
        </StorefrontShell>
      </body>
    </html>
  );
}
