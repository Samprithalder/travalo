'use client';

import { useRouter } from 'next/navigation';
import { Home, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/clsx';
import { Pressable } from '@/components/ui';
import { FoilCard } from '@/components/ui';
import { WebGPUBackground } from '@/components/background/WebGPUBackground';
import { Navigation } from '@/components/layout/Navigation';
import { Footer } from '@/components/layout/Footer';

export default function NotFound() {
  const router = useRouter();

  const handleHome = () => {
    router.push('/');
    router.refresh();
  };

  return (
    <>
      <WebGPUBackground />
      <Navigation />
      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:py-20">
        <div className="w-full max-w-md text-center">
          <FoilCard className="w-full">
            <div className="space-y-6">
              <div className="text-8xl font-display font-bold text-zinc-200">404</div>
              <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">Page not found</h1>
              <p className="text-zinc-600">
                Sorry, we couldn&apos;t find the page you&apos;re looking for.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <Pressable variant="primary" size="md" onClick={handleHome}>
                  <Home className="h-4 w-4 mr-2" />
                  Back to converter
                </Pressable>
                <Pressable variant="ghost" size="md" onClick={handleHome}>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Try again
                </Pressable>
              </div>
            </div>
          </FoilCard>
          <p className="mt-8 text-sm text-zinc-500">
            If you think this is a mistake,{' '}
            <a href="mailto:hello@travalo.app" className="text-emerald-600 hover:underline">
              contact us
            </a>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}