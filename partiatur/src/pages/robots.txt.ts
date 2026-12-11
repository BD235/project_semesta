import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const GET: APIRoute = () => {
  const siteUrl = (env?.PUBLIC_SITE_URL || 'https://partiatur.com').replace(/\/$/, '');
  const robotsTxt = `
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/admin/
Disallow: /pesanan/
Disallow: /*?*token=*

Sitemap: ${siteUrl}/sitemap-index.xml
`.trim();

  return new Response(robotsTxt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
