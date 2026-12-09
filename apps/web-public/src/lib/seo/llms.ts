import { CONTACT, FEATURES } from '@sinnapi/utils/constants';
import {
  clientTerms,
  escrowPolicy,
  generalTerms,
  privacyPolicy,
  vendorTerms,
} from '@sinnapi/content';
import { FAQ_GROUPS } from '@/components/organisms/faqSection/data/faqs';
import {
  CLIENT_JOURNEY,
  VENDOR_JOURNEY,
} from '@/containers/howItWorks/organisms/journeySteps/data/journeys';
import { SITE, SERVICE_REGIONS, VENDOR_CATEGORIES, formatMoney, titleize } from '@/lib/config/site';
import {
  getServiceCategoryOptions,
  getServiceRegions,
  listPricingPlans,
  searchPublicVendors,
} from '@/lib/queries';
import type { PricingPlanModel, VendorListingModel } from '@/lib/types';
import { absoluteUrl, vendorsInRegion } from './config';

/**
 * `/llms.txt` and `/llms-full.txt` — the site described for language models,
 * in the llmstxt.org format: an H1, a one-paragraph summary in a blockquote,
 * then sections of annotated links.
 *
 * Everything is generated from the same sources the pages render (the FAQ
 * data, the how-it-works steps, the live categories, prices and vendors), so
 * the file can never describe a site that no longer exists. Uptake of llms.txt
 * by AI crawlers is still limited; it is cheap, and the full file doubles as a
 * clean, quotable summary for any agent that does fetch it.
 */

type Ref = { key: string; name: string };

async function safe<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch {
    return fallback;
  }
}

async function loadReferences() {
  const [categories, regions] = await Promise.all([
    safe<Ref[]>(getServiceCategoryOptions, []),
    safe<Ref[]>(getServiceRegions, []),
  ]);
  return {
    categories:
      categories.length > 0
        ? categories
        : VENDOR_CATEGORIES.map((key) => ({ key, name: titleize(key) })),
    regions:
      regions.length > 0 ? regions : SERVICE_REGIONS.map((key) => ({ key, name: titleize(key) })),
  };
}

const link = (title: string, path: string, note?: string) =>
  `- [${title}](${absoluteUrl(path)})${note ? `: ${note}` : ''}`;

function header(): string {
  return [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `${SITE.name} is an online marketplace for event services, based in Kampala, Uganda. Clients and event planners search and compare verified vendors — photographers, videographers, caterers, decorators, venues, MCs, DJs, make-up artists and more — request quotations, and book. Payment can go directly to the vendor or through Sinnapi Escrow, which holds the money until the client confirms the service was delivered. Every vendor passes an approval process (application review, due-diligence checks and a signed MOU) before appearing publicly. Browsing and searching is free; an account is needed to ${FEATURES.clientVendorMessaging ? 'chat, ' : ''}request a quotation or book. Vendors pay a subscription to be listed.`,
  ].join('\n');
}

function keyPages(): string {
  return [
    '## Key pages',
    '',
    link(
      'Find vendors',
      '/vendors',
      'searchable directory of verified event vendors (filters: category, region, price, rating)',
    ),
    link('Offers & discounts', '/offers', 'live, time-limited promotions from vendors'),
    link('Events & inspiration', '/events', 'real events, and open events looking for vendors'),
    link('How it works', '/how-it-works', 'the client and vendor journeys step by step'),
    link('Pricing', '/pricing', 'vendor subscription plans and prices'),
    link('FAQ', '/faq', 'answers for clients and for vendors'),
    link('Become a vendor', '/apply', 'how an event business applies to be listed'),
    link('About', '/about', 'mission, vision and story'),
    link('Contact', '/contact', `${CONTACT.email}, ${CONTACT.phone} (also WhatsApp)`),
  ].join('\n');
}

function referenceSections(categories: Ref[], regions: Ref[]): string {
  return [
    '## Vendor categories',
    '',
    ...categories.map((c) => link(`${c.name} vendors`, `/vendors/category/${c.key}`)),
    '',
    '## Vendors by region',
    '',
    ...regions.map((r) => link(vendorsInRegion(r.name), `/vendors/region/${r.key}`)),
  ].join('\n');
}

function policies(): string {
  return [
    '## Policies',
    '',
    link(generalTerms.title, '/terms', generalTerms.subtitle),
    link(clientTerms.title, '/client-event-planner-terms', clientTerms.subtitle),
    link(vendorTerms.title, '/vendor-terms', vendorTerms.subtitle),
    link(escrowPolicy.title, '/escrow-policy', escrowPolicy.subtitle),
    link(privacyPolicy.title, '/privacy', privacyPolicy.subtitle),
  ].join('\n');
}

export async function buildLlmsTxt(): Promise<string> {
  const { categories, regions } = await loadReferences();
  return [
    header(),
    keyPages(),
    referenceSections(categories, regions),
    policies(),
    [
      '## Optional',
      '',
      link(
        'Full text for language models',
        '/llms-full.txt',
        'FAQ answers, how-it-works steps, current plan prices and the vendor directory',
      ),
    ].join('\n'),
    '',
  ].join('\n\n');
}

function faqSection(): string {
  return [
    '## Frequently asked questions',
    ...FAQ_GROUPS.flatMap((group) => [
      '',
      `### ${group.label}`,
      ...group.faqs.flatMap((faq) => ['', `**${faq.question}**`, '', faq.answer]),
    ]),
  ].join('\n');
}

function journeySection(): string {
  return [
    '## How it works',
    ...[CLIENT_JOURNEY, VENDOR_JOURNEY].flatMap((journey) => [
      '',
      `### ${journey.eyebrow}: ${journey.title}`,
      '',
      journey.subtitle,
      '',
      ...journey.steps.map((step, i) => `${i + 1}. **${step.title}** — ${step.body}`),
    ]),
  ].join('\n');
}

function pricingSection(plans: PricingPlanModel[]): string {
  if (plans.length === 0) return '';
  const lines = plans.map((plan) => {
    const monthly = formatMoney(plan.price_monthly, plan.currency);
    const annual = formatMoney(plan.price_annual, plan.currency);
    const prices = [monthly && `${monthly}/month`, annual && `${annual}/year`]
      .filter(Boolean)
      .join(' or ');
    const trial = plan.trial_days > 0 ? ` ${plan.trial_days}-day free trial.` : '';
    const summary = plan.tagline ?? plan.description ?? '';
    return `- **${plan.name}**${prices ? ` — ${prices}` : ''}.${trial}${summary ? ` ${summary}` : ''}`;
  });
  return [
    '## Vendor subscription plans',
    '',
    `Current prices, as shown on ${absoluteUrl('/pricing')}:`,
    '',
    ...lines,
  ].join('\n');
}

function vendorSection(vendors: VendorListingModel[], categories: Ref[]): string {
  if (vendors.length === 0) return '';
  const names = new Map(categories.map((c) => [c.key, c.name]));
  const lines = vendors.map((v) => {
    const facts = [
      v.categories.map((key) => names.get(key) ?? titleize(key)).join(', '),
      v.base_city,
      v.review_count > 0
        ? `rated ${Number(v.avg_rating).toFixed(1)}/5 (${v.review_count} review${v.review_count === 1 ? '' : 's'})`
        : null,
      v.starting_price ? `from ${formatMoney(v.starting_price, v.starting_price_currency)}` : null,
    ].filter(Boolean);
    return link(v.business_name, `/vendors/${v.slug}`, facts.join(' · '));
  });
  return ['## Vendor directory', '', ...lines].join('\n');
}

export async function buildLlmsFullTxt(): Promise<string> {
  const [{ categories, regions }, plans, vendorPage] = await Promise.all([
    loadReferences(),
    safe(() => listPricingPlans(), [] as PricingPlanModel[]),
    safe(() => searchPublicVendors({ sort: 'rating' }, { limit: 500 }), {
      vendors: [] as VendorListingModel[],
      total: 0,
      offset: 0,
    }),
  ]);

  return [
    header(),
    keyPages(),
    journeySection(),
    faqSection(),
    pricingSection(plans),
    referenceSections(categories, regions),
    vendorSection(vendorPage.vendors, categories),
    policies(),
    '',
  ]
    .filter((section) => section !== '')
    .join('\n\n');
}
