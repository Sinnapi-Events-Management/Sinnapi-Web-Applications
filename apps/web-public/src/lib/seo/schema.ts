import { CONTACT } from '@sinnapi/utils/constants';
import { SITE, formatMoney } from '@/lib/config/site';
import type {
  EventCardModel,
  PackageModel,
  PricingPlanModel,
  VendorCardModel,
  VendorDetailModel,
  VendorMediaModel,
} from '@/lib/types';
import { PRIMARY_COUNTRY, SCHEMA_IDS, SOCIAL_PROFILES, absoluteUrl } from './config';
import { ogImagePath, type OgTarget } from './metadata';

/**
 * schema.org builders for the public site.
 *
 * Every entity states only what the database or this codebase actually knows.
 * Structured data that claims more than the visible page is a manual-action
 * risk with Google, and answer engines quote it as fact — so nothing here is
 * inferred: no invented prices, addresses, opening hours or review authors.
 *
 * Site-wide entities carry stable `@id`s (`SCHEMA_IDS`) so a vendor page can say
 * "listed on" the same Organization the home page describes, and engines merge
 * them into one knowledge-graph node.
 */

const CONTEXT = 'https://schema.org';

const UGANDA = { '@type': 'Country', name: PRIMARY_COUNTRY.name } as const;

export function organizationSchema() {
  return {
    '@type': 'Organization',
    '@id': SCHEMA_IDS.organization,
    name: SITE.name,
    url: SITE.url,
    description: SITE.description,
    slogan: SITE.tagline,
    logo: {
      '@type': 'ImageObject',
      '@id': SCHEMA_IDS.logo,
      url: absoluteUrl('/logo.png'),
      contentUrl: absoluteUrl('/logo.png'),
      width: 626,
      height: 399,
      caption: SITE.name,
    },
    image: { '@id': SCHEMA_IDS.logo },
    email: CONTACT.email,
    telephone: CONTACT.phone.replace(/\s+/g, ''),
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Kampala',
      addressCountry: PRIMARY_COUNTRY.code,
    },
    areaServed: UGANDA,
    sameAs: SOCIAL_PROFILES,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: CONTACT.email,
        telephone: CONTACT.phone.replace(/\s+/g, ''),
        areaServed: PRIMARY_COUNTRY.code,
        availableLanguage: ['English'],
      },
    ],
  };
}

export function websiteSchema() {
  return {
    '@type': 'WebSite',
    '@id': SCHEMA_IDS.website,
    name: SITE.name,
    url: SITE.url,
    description: SITE.description,
    inLanguage: 'en',
    publisher: { '@id': SCHEMA_IDS.organization },
    // The vendor directory's own search box reads `?q=`.
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${SITE.url}/vendors?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

/** The site-wide graph, emitted once from the root layout. */
export function siteGraph() {
  return { '@context': CONTEXT, '@graph': [organizationSchema(), websiteSchema()] };
}

export type Crumb = { name: string; path: string };

export function breadcrumbSchema(crumbs: Crumb[]) {
  const all = [{ name: 'Home', path: '/' }, ...crumbs];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: all.map((crumb, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

type WebPageType =
  | 'WebPage'
  | 'AboutPage'
  | 'ContactPage'
  | 'FAQPage'
  | 'CollectionPage'
  | 'ItemPage'
  | 'ProfilePage';

/**
 * A page node tied to the WebSite, plus its breadcrumb trail. `extra` lets a
 * page add its own main entity (an ItemList, a FAQ, a business).
 */
export function webPageGraph({
  type = 'WebPage',
  path,
  name,
  description,
  crumbs,
  og,
  extra = [],
  mainEntityId,
}: {
  type?: WebPageType;
  path: string;
  name: string;
  description: string;
  /** The page's share card, also its `primaryImageOfPage`. */
  og: OgTarget;
  crumbs?: Crumb[];
  extra?: object[];
  mainEntityId?: string;
}) {
  const url = absoluteUrl(path);
  const breadcrumb = crumbs ? breadcrumbSchema(crumbs) : null;
  return {
    '@context': CONTEXT,
    '@graph': [
      {
        '@type': type,
        '@id': `${url}#webpage`,
        url,
        name,
        description,
        inLanguage: 'en',
        isPartOf: { '@id': SCHEMA_IDS.website },
        publisher: { '@id': SCHEMA_IDS.organization },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: absoluteUrl(ogImagePath(og)),
          width: 1200,
          height: 630,
        },
        ...(breadcrumb ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
        ...(mainEntityId ? { mainEntity: { '@id': mainEntityId } } : {}),
      },
      ...(breadcrumb ? [{ ...breadcrumb, '@id': `${url}#breadcrumb` }] : []),
      ...extra,
    ],
  };
}

export type FaqEntry = { question: string; answer: string };

/** A question/answer set — the format answer engines quote most readily. */
export function faqSchema(faqs: FaqEntry[], id?: string) {
  return {
    '@type': 'FAQPage',
    ...(id ? { '@id': id } : {}),
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

/** An ordered list of vendor profiles, for directory and landing pages. */
export function vendorItemListSchema(vendors: VendorCardModel[], name: string) {
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: vendors.length,
    itemListOrder: 'https://schema.org/ItemListUnordered',
    itemListElement: vendors.map((vendor, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: absoluteUrl(`/vendors/${vendor.slug}`),
      name: vendor.business_name,
    })),
  };
}

export function eventItemListSchema(events: EventCardModel[], name: string) {
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: events.length,
    itemListElement: events.map((event, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: absoluteUrl(`/events/${event.id}`),
      name: event.title,
    })),
  };
}

/**
 * A vendor as a LocalBusiness. `logo` is the business logo (`primary_image_url`
 * is the logo — see the portals' logo rules); `image` is their real portfolio.
 * Packages become `makesOffer` services by name only: package prices come from
 * tiers and line items, and a single number here would contradict the page.
 */
export function vendorBusinessSchema({
  vendor,
  media,
  packages,
  categoryNames = [],
}: {
  vendor: VendorDetailModel;
  media: VendorMediaModel[];
  packages: PackageModel[];
  categoryNames?: string[];
}) {
  const url = absoluteUrl(`/vendors/${vendor.slug}`);
  const photos = media
    .filter((m) => m.media_type === 'image' && m.url)
    .slice(0, 8)
    .map((m) => m.url as string);
  const startingPrice = formatMoney(vendor.starting_price, vendor.starting_price_currency);

  return {
    '@type': 'LocalBusiness',
    '@id': `${url}#business`,
    name: vendor.business_name,
    description: vendor.biography ?? undefined,
    url,
    logo: vendor.primary_image_url ?? undefined,
    image: photos.length > 0 ? photos : (vendor.primary_image_url ?? undefined),
    sameAs: vendor.website && /^https?:\/\//i.test(vendor.website) ? [vendor.website] : undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: vendor.base_city ?? undefined,
      addressCountry: PRIMARY_COUNTRY.code,
    },
    areaServed: UGANDA,
    knowsAbout: categoryNames.length > 0 ? categoryNames : undefined,
    priceRange: startingPrice ? `From ${startingPrice}` : undefined,
    aggregateRating:
      vendor.review_count > 0
        ? {
            '@type': 'AggregateRating',
            ratingValue: Number(vendor.avg_rating).toFixed(1),
            reviewCount: vendor.review_count,
            bestRating: 5,
            worstRating: 1,
          }
        : undefined,
    makesOffer:
      packages.length > 0
        ? packages.map((pkg) => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: pkg.name,
              description: pkg.summary ?? undefined,
              provider: { '@id': `${url}#business` },
            },
          }))
        : undefined,
  };
}

export function eventSchema(event: EventCardModel) {
  const url = absoluteUrl(`/events/${event.id}`);
  return {
    '@type': 'Event',
    '@id': `${url}#event`,
    name: event.title,
    description: event.description ?? undefined,
    startDate: event.event_date ?? undefined,
    image: event.cover_image_url ?? undefined,
    url,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: event.location
      ? {
          '@type': 'Place',
          name: event.location,
          address: {
            '@type': 'PostalAddress',
            addressLocality: event.location,
            addressCountry: PRIMARY_COUNTRY.code,
          },
        }
      : undefined,
  };
}

/**
 * Vendor subscription plans as one Service with an Offer per plan and billing
 * cycle — what "how much does Sinnapi cost for vendors" should resolve to.
 */
export function pricingSchema(plans: PricingPlanModel[]) {
  const offers = plans.flatMap((plan) => {
    const rows: object[] = [];
    if (plan.price_monthly != null) {
      rows.push({
        '@type': 'Offer',
        name: `${plan.name} — monthly`,
        description: plan.tagline ?? plan.description ?? undefined,
        price: plan.price_monthly,
        priceCurrency: plan.currency,
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: plan.price_monthly,
          priceCurrency: plan.currency,
          billingDuration: 'P1M',
          unitText: 'MONTH',
        },
        url: absoluteUrl('/pricing'),
      });
    }
    if (plan.price_annual != null) {
      rows.push({
        '@type': 'Offer',
        name: `${plan.name} — annual`,
        description: plan.tagline ?? plan.description ?? undefined,
        price: plan.price_annual,
        priceCurrency: plan.currency,
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: plan.price_annual,
          priceCurrency: plan.currency,
          billingDuration: 'P1Y',
          unitText: 'YEAR',
        },
        url: absoluteUrl('/pricing'),
      });
    }
    return rows;
  });

  return {
    '@type': 'Service',
    '@id': `${absoluteUrl('/pricing')}#service`,
    name: `${SITE.name} vendor subscription`,
    serviceType: 'Event vendor marketplace listing',
    provider: { '@id': SCHEMA_IDS.organization },
    areaServed: UGANDA,
    offers,
  };
}

/**
 * A step-by-step journey (how-it-works). Google no longer shows HowTo rich
 * results, but answer engines still read ordered steps as the answer to "how do
 * I…" — and these are the steps the page itself prints.
 */
export function howToSchema(
  journey: { title: string; subtitle: string; steps: { title: string; body: string }[] },
  /** A node id (fragment) for this journey, not necessarily an on-page anchor. */
  id: string,
) {
  return {
    '@type': 'HowTo',
    '@id': absoluteUrl(id),
    name: journey.title,
    description: journey.subtitle,
    step: journey.steps.map((step, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: step.title,
      text: step.body,
    })),
  };
}
