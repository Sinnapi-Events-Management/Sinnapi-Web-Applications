/**
 * The two record sections under the quote, mirrored into the URL
 * (`/quotations/:id?tab=messages`).
 *
 * The page used to split into five tabs (overview, quote, payment, messages,
 * progress). The 2026-12-20 redesign put the quote, the details and the money
 * on the page itself — a two-column layout with a sticky summary — so only the
 * two sections that are a record or a conversation stay behind tabs. `history`
 * is the default and is represented by the absence of the parameter.
 *
 * Stale links (`?tab=payment`, `?tab=progress`) fall back to the default, which
 * is harmless: everything those tabs showed is now on the page.
 *
 * The vendor's page still uses the old five names; it follows in its own task.
 */
export const QUOTATION_TABS = ['history', 'messages'] as const;

export type QuotationTab = (typeof QUOTATION_TABS)[number];
