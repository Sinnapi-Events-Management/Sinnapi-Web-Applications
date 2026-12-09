/**
 * The hand-off from the /apply header's quick start to the full application at
 * /apply/register: business name and phone, typed once.
 *
 * sessionStorage, not the query string: a phone number in a URL ends up in
 * server logs, analytics and the Referer of every link on the next page. The
 * draft lives only in this tab, and the form takes it once (read + delete), so
 * it never outlives the visit or pre-fills a later, unrelated application.
 */
export const VENDOR_APPLY_HREF = '/apply/register';

const KEY = 'sinnapi-vendor-apply-draft';

export type VendorApplyDraft = { businessName: string; ownerPhone: string };

export function saveVendorApplyDraft(draft: VendorApplyDraft) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    /* storage blocked: the form simply starts empty */
  }
}

/** Reads the draft and deletes it. Null when there is none or it is malformed. */
export function takeVendorApplyDraft(): VendorApplyDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VendorApplyDraft>;
    return {
      businessName: typeof parsed.businessName === 'string' ? parsed.businessName : '',
      ownerPhone: typeof parsed.ownerPhone === 'string' ? parsed.ownerPhone : '',
    };
  } catch {
    return null;
  }
}
