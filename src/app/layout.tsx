import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Toaster } from 'sonner';
import { SITE_URL } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  title: 'Travalo — Fast Currency Converter & Travel Companion',
  description: 'Instant, offline-capable currency conversion with live rates. Built for travelers.',
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: 'Travalo — Fast Currency Converter & Travel Companion',
    description: 'Instant, offline-capable currency conversion with live rates. Built for travelers.',
    type: 'website',
    locale: 'en_US',
    siteName: 'Travalo',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Travalo — Fast Currency Converter & Travel Companion',
    description: 'Instant, offline-capable currency conversion with live rates.',
  },
  robots: { index: true, follow: true },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico',
  },
  manifest: '/site.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#FAFAFA',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

const plusJakarta = localFont({
  src: '../../public/fonts/PlusJakartaSans-Variable.ttf',
  variable: '--font-display',
  display: 'swap',
});

const inter = localFont({
  src: '../../public/fonts/Inter-Variable.ttf',
  variable: '--font-ui',
  display: 'swap',
});

const jetbrainsMono = localFont({
  src: '../../public/fonts/JetBrainsMono-Variable.ttf',
  variable: '--font-mono',
  display: 'swap',
});

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const fontClass = `${plusJakarta.variable} ${inter.variable} ${jetbrainsMono.variable}`;

  return (
    <html lang="en" className={fontClass}>
      <body className="min-h-screen flex flex-col antialiased">
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}