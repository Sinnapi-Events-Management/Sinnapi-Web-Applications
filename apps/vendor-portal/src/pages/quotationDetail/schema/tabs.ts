/**
 * The two record sections under the quote, mirrored into the URL
 * (`/quotations/:id?tab=messages`).
 *
 * Redesign 2026-12-20, matching the client's page: the quote, the details and
 * the money are now on the page itself (two columns, sticky summary), so only
 * the record and the conversation stay behind tabs. `history` is the default
 * and is represented by the absence of the parameter. Stale `?tab=overview`,
 * `?tab=quote`, `?tab=payment` or `?tab=progress` links fall back to it, and
 * everything those tabs showed is on the page.
 */
export const QUOTATION_TABS = ['history', 'messages'] as const;

export type QuotationTab = (typeof QUOTATION_TABS)[number];
