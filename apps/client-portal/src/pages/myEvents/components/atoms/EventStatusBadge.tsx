import { Box } from '@sinnapi/ui';

type Props = { status: string };

/**
 * Where the event stands, in plain words: "Open" means vendors can see it and
 * express interest; "Closed" means they can't. A dot plus a word, so the
 * meaning never rests on colour alone. Sits on the cover, so it carries its
 * own white plate rather than relying on the photo underneath.
 */
const LABELS: Record<string, { label: string; dot: string }> = {
  published: { label: 'Open', dot: '#2E7D32' },
  closed: { label: 'Closed', dot: '#8A8494' },
  archived: { label: 'Archived', dot: '#8A8494' },
  draft: { label: 'Draft', dot: '#B9890F' },
};

export default function EventStatusBadge({ status }: Props) {
  const spec = LABELS[status] ?? { label: status, dot: '#8A8494' };
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: 1.25,
        height: 26,
        borderRadius: 999,
        bgcolor: 'rgba(255,255,255,.94)',
        color: '#1A1320',
        fontSize: '0.75rem',
        fontWeight: 700,
        boxShadow: '0 2px 8px -2px rgba(16, 24, 40, .25)',
        whiteSpace: 'nowrap',
      }}
    >
      <Box component="span" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: spec.dot }} />
      {spec.label}
    </Box>
  );
}
