import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/config/site';
import { IS_INDEXABLE } from '@/lib/seo/config';

/**
 * Paths with nothing to index: token-only pages (meaningless without the link
 * from an email) and the vendor application form (`/apply` is the page that
 * ranks). Sign-in and sign-up are deliberately NOT here — they carry
 * `noindex, follow`, and a crawler has to be allowed to fetch a page to see that.
 */
const DISALLOW = ['/unsubscribe', '/subscription/', '/maintenance', '/apply/register'];

/**
 * Crawlers named explicitly, all allowed — Sinnapi wants to be found and cited
 * by answer engines as well as classic search, and to be known to the models
 * behind them. Listed by name so the policy is visible and easy to change per
 * bot; a named group replaces the `*` group for that bot, which is why each one
 * repeats the same disallow list.
 *
 *   Search/answer:  OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User,
 *                   PerplexityBot, Perplexity-User, Applebot, DuckAssistBot
 *   Model training: GPTBot, ClaudeBot, Google-Extended (a control token, not a
 *                   crawler), Applebot-Extended, CCBot, meta-externalagent
 */
const AI_AGENTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'Claude-SearchBot',
  'Claude-User',
  'ClaudeBot',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot',
  'Applebot-Extended',
  'DuckAssistBot',
  'CCBot',
  'meta-externalagent',
];

export default function robots(): MetadataRoute.Robots {
  // Any deployment that is not the canonical production origin stays out of
  // every index: see `IS_INDEXABLE`.
  if (!IS_INDEXABLE) {
    return { rules: [{ userAgent: '*', disallow: '/' }] };
  }

  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: DISALLOW },
      { userAgent: AI_AGENTS, allow: '/', disallow: DISALLOW },
    ],
    sitemap: [`${SITE.url}/sitemap.xml`, `${SITE.url}/sitemap-images.xml`],
  };
}
