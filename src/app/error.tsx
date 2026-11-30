'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Home, AlertCircle, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/clsx';
import { Pressable } from '@/components/ui';
import { FoilCard } from '@/components/ui';
import { WebGPUBackground } from '@/components/background/WebGPUBackground';
import { Navigation } from '@/components/layout/Navigation';
import { Footer } from '@/components/layout/Footer';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  const router = useRouter();

  useEffect(() => {
    console.error('Application error:', error);
  }, [error]);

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
              <AlertCircle className="h-16 w-16 text-emerald-600 mx-auto" />
              <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">Something went wrong</h1>
              <p className="text-zinc-600">
                We encountered an unexpected error. Please try again.
              </p>
              {error.digest && (
                <p className="text-xs text-zinc-400 font-mono">
                  Error ID: {error.digest}
                </p>
              )}
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <Pressable variant="primary" size="md" onClick={handleHome}>
                  <Home className="h-4 w-4 mr-2" />
                  Back to converter
                </Pressable>
                <Pressable variant="ghost" size="md" onClick={reset}>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Retry
                </Pressable>
              </div>
            </div>
          </FoilCard>
          <p className="mt-8 text-sm text-zinc-500">
            If the problem persists,{' '}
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