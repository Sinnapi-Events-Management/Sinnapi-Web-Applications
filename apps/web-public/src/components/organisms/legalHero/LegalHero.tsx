import type { LegalDocument } from '@sinnapi/content';
import EventAvailable from '@mui/icons-material/EventAvailable';
import PublicOutlined from '@mui/icons-material/PublicOutlined';
import PageHero, { type PageHeroTick } from '@/components/organisms/pageHero';
import type { LegalHeroChrome } from './types';

export interface LegalHeroProps extends LegalHeroChrome {
  /**
   * The document this hero introduces. Its `title`, `effectiveDate` and
   * `jurisdiction` are the single source of truth — the paired `LegalContent`
   * renders with `hideHeader` so the title lives here, not twice.
   */
  document: Pick<LegalDocument, 'title' | 'effectiveDate' | 'jurisdiction'>;
}

/**
 * Header for the public legal pages (Terms, Vendor Terms, Client Terms, Escrow
 * Policy, Privacy): the shared `PageHero`, with when the document takes effect
 * and where it applies as its first two ticks, then one plain-language point.
 * No action buttons: a legal page's job is to be read.
 */
export default function LegalHero({ document, tick, image, imagePosition }: LegalHeroProps) {
  const { title, effectiveDate, jurisdiction } = document;
  const ticks: PageHeroTick[] = [
    { label: `Effective ${effectiveDate}`, Icon: EventAvailable },
    ...(jurisdiction
      ? [
          {
            // "Global" is the stored value; "Global jurisdiction" reads as jargon.
            label: jurisdiction === 'Global' ? 'Applies worldwide' : `${jurisdiction} jurisdiction`,
            Icon: PublicOutlined,
          },
        ]
      : []),
    tick,
  ];

  return <PageHero title={title} ticks={ticks} image={image} imagePosition={imagePosition} />;
}
