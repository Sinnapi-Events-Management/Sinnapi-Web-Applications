import { useCallback } from 'react';
import { useSavedVendorIds, useToggleSavedVendor } from '@/hooks/queries';

/**
 * The heart on every marketplace card (Discover vendors, Offers): is this
 * vendor saved, and flip it. Optimistic — see `useToggleSavedVendor`.
 */
export function useSavedVendorToggle() {
  const saved = useSavedVendorIds();
  const toggle = useToggleSavedVendor();

  const savedIds = saved.data;
  const isSaved = useCallback((vendorId: string) => savedIds?.has(vendorId) ?? false, [savedIds]);

  const { mutate } = toggle;
  const toggleSaved = useCallback(
    (vendorId: string) => mutate({ vendorId, save: !(savedIds?.has(vendorId) ?? false) }),
    [mutate, savedIds],
  );

  return {
    isSaved,
    toggleSaved,
    savedCount: savedIds?.size ?? 0,
    /** Set when a save/unsave was refused; the page shows it once. */
    saveError: toggle.error,
  };
}
