import { routes, type VercelConfig } from '@vercel/config/v1';

export const config: VercelConfig = {
  framework: 'nextjs',
  buildCommand: 'pnpm build',
  devCommand: 'pnpm dev',
  installCommand: 'pnpm install',
  headers: [
    routes.cacheControl('/shaders/(.*)', { public: true, maxAge: '1 year', immutable: true }),
  ],
};