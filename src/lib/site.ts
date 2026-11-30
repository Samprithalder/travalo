/** Canonical site URL. Override with NEXT_PUBLIC_SITE_URL in the deployment env. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://travalo-ashy.vercel.app'
).replace(/\/$/, '');
