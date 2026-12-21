import { useId } from 'react';
import { Box, useTheme } from '@sinnapi/ui';

type Props = { values: number[]; width?: number; height?: number };

/**
 * A tiny trend line for a KPI cell, drawn as plain SVG so the headline strip
 * never waits on (or downloads) the chart library. Decorative: the figure
 * beside it carries the meaning, so it is hidden from screen readers.
 */
export default function MiniSpark({ values, width = 96, height = 32 }: Props) {
  const theme = useTheme();
  const gradientId = useId();
  if (values.length < 2 || values.every((v) => v === 0)) return null;

  const max = Math.max(...values);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const pad = 2;
  const step = (width - pad * 2) / (values.length - 1);
  const points = values.map((v, i) => [
    pad + i * step,
    pad + (height - pad * 2) * (1 - (v - min) / span),
  ]);
  const line = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${pad},${height - pad} ${line} ${width - pad},${height - pad}`;
  const stroke = theme.palette.secondary.main;

  return (
    <Box
      component="svg"
      aria-hidden
      width={width}
      height={height}
      sx={{ flexShrink: 0, display: 'block' }}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={0.25} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gradientId})`} />
      <polyline
        points={line}
        fill="none"
        stroke={stroke}
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Box>
  );
}
