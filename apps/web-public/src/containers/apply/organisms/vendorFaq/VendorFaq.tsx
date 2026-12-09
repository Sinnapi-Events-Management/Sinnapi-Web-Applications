import { Container, Stack } from '@sinnapi/ui/atoms';
import SectionHeading from '@/components/molecules/sectionHeading';
import ScrollReveal from '@/components/atoms/scrollReveal';
import { FaqItem } from '@/components/organisms/faqSection';
import { staggerDelay } from '@/lib/motion';
import { VENDOR_FAQS } from './data/faqs';

/**
 * Vendor FAQ — progressive disclosure of the questions that would otherwise stall
 * an application. Uses the site's shared question card (`FaqItem`) in a single
 * centred column; its own questions, no tabs or help card, because the
 * application form is the next step on this page.
 */
export default function VendorFaq() {
  return (
    <Container sx={{ py: { xs: 6, md: 9 } }}>
      <SectionHeading
        align="center"
        overline="Questions & answers"
        title="Everything you need to know before applying"
      />
      <Stack spacing={1.5} sx={{ maxWidth: 760, mx: 'auto' }}>
        {VENDOR_FAQS.map((faq, i) => (
          <ScrollReveal key={faq.question} delay={staggerDelay(i)}>
            <FaqItem {...faq} />
          </ScrollReveal>
        ))}
      </Stack>
    </Container>
  );
}
