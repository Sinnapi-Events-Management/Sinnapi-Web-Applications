'use client';
import { useMemo } from 'react';
import { Box, ButtonBase, Skeleton } from '@mui/material';
import PlayCircleIcon from '@mui/icons-material/PlayCircleFilledWhite';
import { MediaViewer } from '../../media/organisms/MediaViewer';
import { useMediaViewer } from '../../media/hooks/useMediaViewer';
import { posterUrl, toPlayableMedia } from '../../media/schema/mediaSource';
import type { MediaRecord, PlayableMedia } from '../../media/types';
import { useSignedMedia } from '../hooks/postsApi';
import { formatDuration } from '../schema/media';
import type { PostMedia } from '../types';

type Row = MediaRecord & { duration: number | null };

/**
 * A post's photos and videos: up to four tiles, "+N" on the last, and the
 * shared media viewer for the full set. Files come from the private bucket
 * through signed URLs; a YouTube/Vimeo link goes through the media kit's
 * classifier, which is the only thing allowed to decide what gets framed.
 */
export function PostMediaGrid({
  media,
  embedUrl,
  authorName,
}: {
  media: PostMedia[];
  embedUrl: string | null;
  authorName: string;
}) {
  const paths = useMemo(() => media.map((m) => m.path), [media]);
  const signed = useSignedMedia(paths);

  const items = useMemo(() => {
    const rows: Row[] = media.map((m) => ({
      id: m.id,
      media_type: m.type,
      url: signed.data?.[m.path] ?? null,
      caption: m.alt,
      duration: m.duration,
    }));
    if (embedUrl)
      rows.push({
        id: `embed:${embedUrl}`,
        media_type: 'video',
        url: embedUrl,
        caption: null,
        duration: null,
      });
    return toPlayableMedia(rows);
  }, [media, embedUrl, signed.data]);

  const viewer = useMediaViewer(items);

  if (media.length === 0 && !embedUrl) return null;
  if (media.length > 0 && signed.isLoading) {
    return <Skeleton variant="rounded" height={260} sx={{ borderRadius: 3 }} />;
  }
  if (items.length === 0) return null;

  const shown = items.slice(0, 4);
  const extra = items.length - shown.length;
  const layout = GRID[Math.min(shown.length, 4) as 1 | 2 | 3 | 4];

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gap: 0.5,
          borderRadius: 3,
          overflow: 'hidden',
          gridTemplateColumns: layout.columns,
          gridTemplateRows: layout.rows,
        }}
      >
        {shown.map((item, i) => (
          <Tile
            key={item.id}
            item={item}
            index={i}
            total={items.length}
            extra={i === shown.length - 1 ? extra : 0}
            span={layout.span?.[i]}
            authorName={authorName}
            onOpen={() => viewer.openAt(i)}
          />
        ))}
      </Box>
      <MediaViewer
        items={items}
        item={viewer.active}
        index={viewer.index}
        position={viewer.position}
        count={viewer.count}
        fallbackAlt={`Photo from ${authorName}`}
        canStep={viewer.canStep}
        onClose={viewer.close}
        onNext={viewer.next}
        onPrevious={viewer.previous}
        onSelect={viewer.goTo}
        onKeyDown={viewer.onKeyDown}
      />
    </>
  );
}

const GRID = {
  1: { columns: '1fr', rows: 'minmax(200px, 420px)', span: undefined },
  2: { columns: '1fr 1fr', rows: '260px', span: undefined },
  3: { columns: '2fr 1fr', rows: '150px 150px', span: ['1 / span 2'] as (string | undefined)[] },
  4: { columns: '1fr 1fr', rows: '160px 160px', span: undefined },
} as const;

function Tile({
  item,
  index,
  total,
  extra,
  span,
  authorName,
  onOpen,
}: {
  item: PlayableMedia<Row>;
  index: number;
  total: number;
  extra: number;
  span?: string;
  authorName: string;
  onOpen: () => void;
}) {
  const isVideo = item.source.kind !== 'image';
  const still = posterUrl(item.source);
  const label =
    `${isVideo ? 'Video' : 'Photo'} ${index + 1} of ${total}` +
    (item.caption ? `: ${item.caption}` : ` from ${authorName}`) +
    (extra > 0 ? `, and ${extra} more` : '');

  return (
    <ButtonBase
      onClick={onOpen}
      aria-label={label}
      sx={{
        position: 'relative',
        gridRow: span,
        bgcolor: 'grey.900',
        overflow: 'hidden',
        minHeight: 0,
      }}
    >
      {item.source.kind === 'video-file' ? (
        <Box
          component="video"
          src={`${item.source.src}#t=0.1`}
          preload="metadata"
          muted
          playsInline
          aria-hidden
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : still ? (
        <Box
          component="img"
          src={still}
          alt=""
          loading="lazy"
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : null}
      {isVideo && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            color: 'common.white',
          }}
        >
          <PlayCircleIcon sx={{ fontSize: 56, filter: 'drop-shadow(0 2px 6px rgba(0,0,0,.5))' }} />
        </Box>
      )}
      {isVideo && item.duration != null && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            right: 8,
            bottom: 8,
            px: 1,
            borderRadius: 999,
            bgcolor: 'rgba(0,0,0,.6)',
            color: 'common.white',
            fontSize: 14,
          }}
        >
          {formatDuration(item.duration)}
        </Box>
      )}
      {extra > 0 && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            bgcolor: 'rgba(0,0,0,.5)',
            color: 'common.white',
            display: 'grid',
            placeItems: 'center',
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          +{extra}
        </Box>
      )}
    </ButtonBase>
  );
}
