import type { SvgIconComponent } from '@mui/icons-material';
import VerifiedUserOutlined from '@mui/icons-material/VerifiedUserOutlined';
import CategoryOutlined from '@mui/icons-material/CategoryOutlined';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import StarOutlineRounded from '@mui/icons-material/StarOutlineRounded';

export type Stat = {
  label: string;
  value: number;
  decimals?: number;
  suffix?: string;
  icon: SvgIconComponent;
};

// Pre-launch placeholder metrics (kept as-is at the owner's request, 2026-12-02)
// — swap for live figures once data is available.
export const STATS: Stat[] = [
  { label: 'Verified vendors', value: 500, suffix: '+', icon: VerifiedUserOutlined },
  { label: 'Service categories', value: 55, icon: CategoryOutlined },
  { label: 'Regions covered', value: 8, icon: PlaceOutlined },
  { label: 'Avg. vendor rating', value: 4.9, decimals: 1, icon: StarOutlineRounded },
];
