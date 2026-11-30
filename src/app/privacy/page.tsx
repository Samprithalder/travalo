import type { Metadata } from 'next';
import { Navigation } from '@/components/layout/Navigation';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'Privacy — Travalo',
  description: 'How Travalo handles your data.',
};

export default function PrivacyPage() {
  return (
    <>
      <Navigation />
      <main className="flex-1 px-4 py-12 sm:py-20">
        <article className="mx-auto max-w-2xl prose-zinc">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-900 mb-6">
            Privacy
          </h1>
          <div className="space-y-4 text-zinc-600 leading-relaxed">
            <p>
              Travalo is built to work without an account. We do not ask for your
              name, email address, or payment details.
            </p>
            <p>
              Currency selections and cached exchange rates are stored locally in
              your browser so the converter keeps working offline. That data never
              leaves your device.
            </p>
            <p>
              Exchange rates are requested from the public Frankfurter API, which
              is backed by European Central Bank reference rates. Your browser may
              also load fonts and static assets from the site host.
            </p>
            <p>
              We do not sell data or run third-party advertising trackers. If this
              policy changes, the update will be published on this page.
            </p>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
