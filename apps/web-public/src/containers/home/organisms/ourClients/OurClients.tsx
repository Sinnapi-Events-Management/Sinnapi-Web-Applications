import { Container } from '@sinnapi/ui/atoms';
import SectionHeading from '@/components/molecules/sectionHeading';
import ScrollReveal from '@/components/atoms/scrollReveal';
import { CLIENTS } from './data/clients';
import OurClientsSlider from './molecules/OurClientsSlider';

export default function OurClients() {
  return (
    <Container sx={{ py: { xs: 6, md: 9 } }}>
      <ScrollReveal>
        <SectionHeading
          align="center"
          overline="Our clients"
          title="Trusted by Uganda's leading brands"
          subtitle="From corporate galas to product launches, teams across the country plan with Sinnapi."
        />
      </ScrollReveal>
      {/* Interactive client carousel (client component) — keeps this section a
          server component while delegating the embla state to the slider. */}
      {/* One block, not per chip: the carousel moves on its own, and staggering
          chips that slide sideways would read as two motions at once. */}
      <ScrollReveal delay={120}>
        <OurClientsSlider clients={CLIENTS} />
      </ScrollReveal>
    </Container>
  );
}
