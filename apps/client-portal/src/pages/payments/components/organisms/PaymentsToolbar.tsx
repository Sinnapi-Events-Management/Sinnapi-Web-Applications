import {
  Box,
  SearchField,
  StatusTabs,
  Typography,
  type SearchTerm,
  type StatusTabOption,
} from '@sinnapi/ui';
import { ExportMenu, type ExportFormat } from '@sinnapi/ui/export';
import type { PaymentTab } from '../../schema';

type Props = {
  tabs: StatusTabOption<PaymentTab>[];
  tab: PaymentTab;
  onTab: (tab: PaymentTab) => void;
  loadingCounts: boolean;
  search: SearchTerm;
  onExport: (format: ExportFormat) => void;
  exporting: boolean;
  canExport: boolean;
};

/**
 * Tabs on the left; search and export on the right, on one hairline from
 * `md` (the same toolbar as My ratings and My Events). On phones the tabs
 * scroll across the full width and the controls drop below them: search
 * grows, export shrinks to an icon.
 */
export default function PaymentsToolbar({
  tabs,
  tab,
  onTab,
  loadingCounts,
  search,
  onExport,
  exporting,
  canExport,
}: Props) {
  return (
    <Box sx={{ mb: { xs: 2, md: 2.5 } }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'stretch', md: 'flex-end' },
          gap: { xs: 1.5, md: 2 },
          borderBottom: { md: 1 },
          borderColor: { md: 'divider' },
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0, '& > div': { mb: { md: 0 }, borderBottom: { md: 0 } } }}>
          <StatusTabs
            options={tabs}
            value={tab}
            onChange={onTab}
            loadingCounts={loadingCounts}
            ariaLabel="Filter payments by status"
          />
        </Box>

        <Box sx={{ display: 'flex', gap: 1, pb: { md: 1.25 }, alignItems: 'center' }}>
          <Box sx={{ flex: 1, minWidth: 0, width: { md: 280 } }}>
            <SearchField
              size="small"
              value={search.input}
              onChange={search.setInput}
              onClear={search.clear}
              placeholder="Search vendor, booking or reference"
              ariaLabel="Search payments by vendor, booking code or payment reference"
            />
          </Box>
          {/* Icon on phones, labelled from `sm`: two triggers, one handler. */}
          <Box sx={{ display: { xs: 'block', sm: 'none' } }}>
            <ExportMenu
              iconOnly
              label="Export payments"
              onExport={onExport}
              disabled={!canExport || exporting}
            />
          </Box>
          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            <ExportMenu
              size="medium"
              label={exporting ? 'Exporting…' : 'Export'}
              onExport={onExport}
              disabled={!canExport || exporting}
            />
          </Box>
        </Box>
      </Box>
      {search.tooShort && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
          Type at least {search.minLength} characters to search.
        </Typography>
      )}
    </Box>
  );
}
