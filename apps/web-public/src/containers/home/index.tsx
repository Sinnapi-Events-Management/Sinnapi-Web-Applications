import { getHomeData } from './utils/getHomeData';
import HeroSection from './organisms/heroSection';
import EventRibbon from './organisms/eventRibbon';
import CategoryGrid from './organisms/categoryGrid';
import FeaturedVendors from './organisms/featuredVendors';
import Occasions from './organisms/occasions';
import HowItWorks from './organisms/howItWorks';
import StatsBand from './organisms/statsBand';
import GalleryShowcase from './organisms/galleryShowcase';
import EventsInspiration from './organisms/eventsInspiration';
import VendorBand from './organisms/vendorBand';
import OurClients from './organisms/ourClients';
import Testimonials from './organisms/testimonials';
import OurPartners from './organisms/ourPartners';
import FaqSection from './organisms/faqSection';
import FinalCta from './organisms/finalCta';
import { REGION_OPTIONS } from '@/containers/vendors/utils/options';

/** Promises shown on the second ribbon — each is a real platform property. */
const PROMISES = [
  'Verified vendors',
  'Escrow-protected payments',
  'Free to browse',
  'Real reviews from real events',
  'Kampala and across Uganda',
];

/**
 * Home page container. Composes the home organisms and delegates all data
 * fetching to the getHomeData server loader (presentation vs. logic split).
 */
export default async function HomeContainer() {
  const { featured, events, categories, categoryTotal, occasionNames } = await getHomeData();

  return (
    <>
      {/* Funnel: search-first hook → what (categories) → who (featured) → why
          (occasions, how, proof) → inspiration → supply side → social proof
          → objections (FAQ) → close. */}
      <HeroSection categories={categories} regions={REGION_OPTIONS} />
      <EventRibbon items={occasionNames} />
      <CategoryGrid categories={categories} total={categoryTotal} />
      <FeaturedVendors vendors={featured} />
      <Occasions />
      <HowItWorks />
      <StatsBand />
      <GalleryShowcase />
      <EventsInspiration events={events} />
      <VendorBand />
      <EventRibbon items={PROMISES} tone="light" reverse />
      <OurClients />
      <Testimonials />
      <OurPartners />
      <FaqSection />
      <FinalCta />
    </>
  );
}
