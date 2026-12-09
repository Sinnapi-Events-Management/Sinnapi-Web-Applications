import EmailOutlined from '@mui/icons-material/EmailOutlined';
import WhatsApp from '@mui/icons-material/WhatsApp';
import { CONTACT } from '@sinnapi/utils/constants';
import PageHero, { PageHeroActions } from '@/components/organisms/pageHero';
import { IMAGES } from '@/lib/assets';

const waNumber = CONTACT.whatsapp.replace(/[^\d]/g, '');

/**
 * Contact page header: the shared `PageHero`, leading with the two fastest ways
 * to reach us, so visitors who don't want a form can act immediately.
 */
export default function ContactHero() {
  return (
    <PageHero
      title="We'd love to hear from you"
      ticks={['Reply within one business day', 'Email or WhatsApp', 'Clients and vendors welcome']}
      image={IMAGES.weddingCar}
      imagePosition="40% 40%"
    >
      <PageHeroActions
        primary={{
          label: 'Email us',
          href: `mailto:${CONTACT.email}`,
          startIcon: <EmailOutlined />,
        }}
        secondary={{
          label: 'Chat on WhatsApp',
          href: `https://wa.me/${waNumber}`,
          external: true,
          startIcon: <WhatsApp />,
        }}
      />
    </PageHero>
  );
}
