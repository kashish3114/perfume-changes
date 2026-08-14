import './globals.css';
import { CartProvider } from '../lib/CartContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import CartDrawer from '../components/CartDrawer';
import BottomNav from '../components/BottomNav';
import WhatsAppWidget from '../components/WhatsAppWidget';
import CustomCursor from '../components/CustomCursor';
import MetaPixel from '../components/MetaPixel';
import { GoogleAnalytics } from '@next/third-parties/google';

import { getSiteSettings } from '../lib/sanity';

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ishaya.in';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#121212',
};

export const metadata = {
  metadataBase: new URL(baseUrl),
  title: 'Ishaya Luxury Perfume | Luxury Organic Perfumes & Cologne Store',
  description: 'Shop Ishaya Luxury Perfume, a premium organic perfume boutique selling long-lasting oud collections, fresh aquatic notes, floral extracts, and custom gift sets.',
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || 'B7LIHPomx63Arj8fnhdtkNjkfFj5d6fCZJU-8a_gNJE',
  },
};

export default async function RootLayout({ children }) {
  const settings = await getSiteSettings();
  const gaId = process.env.NEXT_PUBLIC_GA_ID || 'G-1WD2Z68Z67';

  return (
    <html lang="en">
      <body>
        <MetaPixel />
        <GoogleAnalytics gaId={gaId} />
        <CartProvider>
          <CustomCursor />
          <Header settings={settings} />
          <main>{children}</main>
          <Footer settings={settings} />
          <CartDrawer />
          <BottomNav />
          <WhatsAppWidget settings={settings} />
        </CartProvider>
      </body>
    </html>
  );
}
