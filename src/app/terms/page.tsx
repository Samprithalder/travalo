import type { Metadata } from 'next';
import { Navigation } from '@/components/layout/Navigation';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'Terms — Travalo',
  description: 'Terms of use for Travalo.',
};

export default function TermsPage() {
  return (
    <>
      <Navigation />
      <main className="flex-1 px-4 py-12 sm:py-20">
        <article className="mx-auto max-w-2xl prose-zinc">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-900 mb-6">
            Terms of use
          </h1>
          <div className="space-y-4 text-zinc-600 leading-relaxed">
            <p>
              Travalo provides currency conversion for general information. Rates
              are sourced from the Frankfurter API and the European Central Bank,
              and may be delayed or unavailable.
            </p>
            <p>
              Conversions are estimates only. Do not rely on them for financial,
              trading, or legal decisions. Always confirm rates with your bank or
              payment provider before making a transaction.
            </p>
            <p>
              The service is provided &ldquo;as is&rdquo; without warranties of any
              kind. We are not liable for losses arising from use of the app or
              from inaccurate or outdated rates.
            </p>
            <p>
              By using Travalo you agree to these terms. Continued use after an
              update constitutes acceptance of the revised terms.
            </p>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
