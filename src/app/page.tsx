import { Metadata } from 'next';
import { fetchRates } from '@/features/currency/api';
import { CurrencyConverter } from '@/components/currency/CurrencyConverter';
import { WebGPUBackground } from '@/components/background/WebGPUBackground';
import { Navigation } from '@/components/layout/Navigation';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'Travalo — Fast Currency Converter & Travel Companion',
  description: 'Instant, offline-capable currency conversion with live rates. Built for travelers.',
};

export default async function HomePage() {
  const rates = await fetchRates();

  return (
    <>
      <WebGPUBackground />
      <Navigation />
      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:py-20">
        <div className="w-full max-w-4xl">
          {/* Hero */}
          <div className="text-center mb-10 sm:mb-16">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-zinc-900 tracking-tight mb-4">
              Travalo
            </h1>
            <p className="text-lg sm:text-xl text-zinc-600 max-w-2xl mx-auto">
              Instant currency conversion with live rates. Works offline. Built for travelers.
            </p>
          </div>

          {/* Converter */}
          <CurrencyConverter initialRates={rates} />

          {/* Trust signal */}
          <p className="mt-8 text-center text-sm text-zinc-500">
            Rates from{' '}
            <a
              href="https://api.frankfurter.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:underline font-medium"
            >
              Frankfurter (ECB)
            </a>{' '}
            • Updated hourly • Cached for offline use
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}