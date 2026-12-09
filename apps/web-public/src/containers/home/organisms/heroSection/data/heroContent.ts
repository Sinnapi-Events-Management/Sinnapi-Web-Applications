import { FEATURES } from '@sinnapi/utils/constants';

/**
 * Hero trust row. Each line must be true today: "Direct messaging" follows the
 * shared feature switch (client–vendor messaging is off as of 2026-12-02), so
 * it reappears by itself when messaging is switched back on.
 */
export const TRUST_SIGNALS = [
  'Verified vendors',
  'Escrow-protected',
  'Quote & compare',
  ...(FEATURES.clientVendorMessaging ? ['Direct messaging'] : []),
];
