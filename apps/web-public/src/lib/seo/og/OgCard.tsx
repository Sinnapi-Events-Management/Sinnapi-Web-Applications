/* eslint-disable @next/next/no-img-element -- satori renders plain <img>, not next/image. */
import { gradientStops, palette, sectionSurface } from '@sinnapi/ui/tokens';
import { OG_SIZE } from '../config';
import { OG_PHOTO_SIZE, OG_TEXT_WIDTH } from './layout';

export type OgCardProps = {
  /** Right-hand photograph, already cropped to the pane (data URI). */
  photo: string | null;
  /** White Sinnapi logo (data URI). */
  sinnapiLogo: string;
  /** Small gold line above the title. */
  eyebrow: string;
  title: string;
  /** Optional supporting line under the title. */
  subtitle?: string | null;
  /**
   * A vendor's own logo (data URI), shown whole on a light plate — over their
   * photo when they have one, filling the pane when they do not.
   */
  badge?: string | null;
  /** Printed bottom-left, e.g. `sinnapi.com/vendors`. */
  footer: string;
  /** Shown large in the pane when there is neither a photo nor a logo. */
  monogram?: string | null;
};

const GOLD = palette.light.secondary.light;
const WHITE = '#FFFFFF';

/** Long titles step down so they still fit the panel in three lines. */
function titleSize(title: string): number {
  if (title.length > 60) return 50;
  if (title.length > 40) return 58;
  if (title.length > 22) return 66;
  return 78;
}

function LogoPlate({ src, size }: { src: string; size: number }) {
  const inner = size - 36;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: 28,
        backgroundColor: WHITE,
        boxShadow: '0 12px 40px rgba(0,0,0,0.28)',
      }}
    >
      <img src={src} alt="" style={{ maxWidth: inner, maxHeight: inner, objectFit: 'contain' }} />
    </div>
  );
}

/**
 * The 1200×630 share card: brand copy on a deep-teal panel at the left, a real
 * photograph at the right, the brand serif throughout. Flexbox only — the one
 * layout model satori supports.
 */
export default function OgCard({
  photo,
  sinnapiLogo,
  eyebrow,
  title,
  subtitle,
  badge,
  footer,
  monogram,
}: OgCardProps) {
  return (
    <div
      style={{
        width: OG_SIZE.width,
        height: OG_SIZE.height,
        display: 'flex',
        backgroundColor: gradientStops.tealDeep,
        fontFamily: 'Cormorant',
      }}
    >
      {/* Copy panel */}
      <div
        style={{
          width: OG_TEXT_WIDTH,
          height: OG_SIZE.height,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '52px 56px 48px',
          backgroundImage: `linear-gradient(160deg, ${palette.light.primary.main} 0%, ${gradientStops.tealDeep} 100%)`,
        }}
      >
        <img src={sinnapiLogo} alt="" height={88} style={{ height: 88, alignSelf: 'flex-start' }} />

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              color: GOLD,
              fontSize: 24,
              fontWeight: 600,
              letterSpacing: 3,
              textTransform: 'uppercase',
            }}
          >
            {eyebrow}
          </div>
          <div
            style={{
              display: 'flex',
              marginTop: 12,
              color: WHITE,
              fontSize: titleSize(title),
              fontWeight: 600,
              lineHeight: 1.04,
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div
              style={{
                display: 'flex',
                marginTop: 16,
                color: 'rgba(255,255,255,0.88)',
                fontSize: 28,
                fontWeight: 500,
                lineHeight: 1.25,
              }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ display: 'flex', width: 48, height: 3, backgroundColor: GOLD }} />
          <div
            style={{
              display: 'flex',
              marginLeft: 14,
              color: WHITE,
              fontSize: 24,
              fontWeight: 600,
              letterSpacing: 0.5,
            }}
          >
            {footer}
          </div>
        </div>
      </div>

      {/* Picture pane */}
      <div
        style={{
          position: 'relative',
          width: OG_PHOTO_SIZE.width,
          height: OG_PHOTO_SIZE.height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: sectionSurface.soft,
          borderLeft: `4px solid ${GOLD}`,
        }}
      >
        {photo ? (
          <img
            src={photo}
            alt=""
            width={OG_PHOTO_SIZE.width}
            height={OG_PHOTO_SIZE.height}
            style={{ position: 'absolute', top: 0, left: 0, objectFit: 'cover' }}
          />
        ) : null}
        {badge && photo ? (
          <div style={{ position: 'absolute', right: 32, bottom: 32, display: 'flex' }}>
            <LogoPlate src={badge} size={168} />
          </div>
        ) : null}
        {badge && !photo ? <LogoPlate src={badge} size={340} /> : null}
        {!badge && !photo && monogram ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 300,
              height: 300,
              borderRadius: 150,
              border: `3px solid ${GOLD}`,
              color: palette.light.primary.main,
              fontSize: 170,
              fontWeight: 600,
            }}
          >
            {monogram}
          </div>
        ) : null}
      </div>
    </div>
  );
}
