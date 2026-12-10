'use client';
import { useRef } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import { QuotedPost } from '../molecules/QuotedPost';
import { usePostComposer, type ComposerMode } from '../hooks/usePostComposer';
import { usePostCategories } from '../hooks/postsApi';
import { fullTime } from '../schema/copy';
import { POST_MAX_BODY, POST_MAX_MEDIA, POST_MEDIA_ACCEPT, formatDuration } from '../schema/media';
import type { Post } from '../types';

export type PostCategoryOption = { id: string; name: string };

/**
 * Create, quote or edit a post. Full screen on a phone. Editing changes words,
 * link and category only — photos and videos stay as posted.
 */
export function PostComposerDialog({
  open,
  mode = { kind: 'new' },
  categories: categoriesProp,
  onClose,
  onPosted,
}: {
  open: boolean;
  mode?: ComposerMode;
  /** Defaults to the active service categories. */
  categories?: PostCategoryOption[];
  onClose: () => void;
  onPosted?: (post: Post) => void;
}) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const fileInput = useRef<HTMLInputElement>(null);
  const fetched = usePostCategories();
  const categories = categoriesProp ?? fetched.data ?? [];
  const c = usePostComposer({
    open,
    mode,
    onDone: (post) => {
      onPosted?.(post);
      onClose();
    },
  });

  const title =
    mode.kind === 'edit'
      ? 'Edit post'
      : mode.kind === 'quote'
        ? 'Repost with your thoughts'
        : 'Create post';
  const showMedia = mode.kind !== 'edit';
  const days = c.restriction?.ends_at ? ` until ${fullTime(c.restriction.ends_at)}` : '';

  return (
    <Dialog
      open={open}
      onClose={c.pending ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={phone}
      aria-labelledby="composer-title"
    >
      <DialogTitle
        id="composer-title"
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
      >
        {title}
        <IconButton aria-label="Close" onClick={onClose} disabled={c.pending}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {c.restricted && (
          <Alert severity="error">
            Sinnapi has stopped this account from posting{days}. Reason: {c.restriction?.reason}.
            Contact support if you think this is a mistake.
          </Alert>
        )}
        {c.atLimit && (
          <Alert severity="info">
            You have reached today’s limit for posts. You can post again tomorrow.
          </Alert>
        )}

        {c.identities.length > 1 && mode.kind !== 'edit' && (
          <TextField
            select
            label="Posting as"
            value={c.identity}
            onChange={(e) => c.setIdentity(e.target.value as typeof c.identity)}
          >
            {c.identities.map((a) => (
              <MenuItem key={a.kind} value={a.kind}>
                {a.name}
                {a.kind === 'vendor' ? ' (your business)' : a.kind === 'person' ? ' (you)' : ''}
              </MenuItem>
            ))}
          </TextField>
        )}

        <TextField
          autoFocus
          multiline
          minRows={4}
          label={
            mode.kind === 'quote' ? 'Say something about this' : 'What would you like to share?'
          }
          value={c.body}
          onChange={(e) => c.setBody(e.target.value)}
          error={c.body.length > POST_MAX_BODY}
          helperText={`${c.body.length.toLocaleString('en-UG')} / ${POST_MAX_BODY.toLocaleString('en-UG')}`}
          FormHelperTextProps={{ sx: { textAlign: 'right', mr: 0 } }}
        />

        {mode.kind === 'quote' && <QuotedPost original={mode.post} />}

        {showMedia && mode.kind !== 'quote' && (
          <Box>
            <input
              ref={fileInput}
              type="file"
              accept={POST_MEDIA_ACCEPT}
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files) void c.addFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                gap: 1,
              }}
            >
              {c.media.map((m, i) => (
                <Box key={m.key} sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  <Box
                    sx={{
                      position: 'relative',
                      height: 96,
                      borderRadius: 2,
                      overflow: 'hidden',
                      bgcolor: 'grey.900',
                    }}
                  >
                    {m.type === 'image' ? (
                      <Box
                        component="img"
                        src={m.previewUrl}
                        alt=""
                        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <Box
                        component="video"
                        src={m.previewUrl}
                        muted
                        aria-hidden
                        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    )}
                    {m.type === 'video' && (
                      <Typography
                        component="span"
                        sx={{
                          position: 'absolute',
                          left: 6,
                          bottom: 4,
                          color: 'common.white',
                          fontSize: 13,
                          bgcolor: 'rgba(0,0,0,.6)',
                          px: 0.75,
                          borderRadius: 999,
                        }}
                      >
                        ▶ {formatDuration(m.duration)}
                      </Typography>
                    )}
                    <IconButton
                      size="small"
                      aria-label={`Remove ${m.type === 'video' ? 'video' : 'photo'} ${i + 1}`}
                      onClick={() => c.removeMedia(m.key)}
                      sx={{
                        position: 'absolute',
                        top: 4,
                        right: 4,
                        bgcolor: 'rgba(0,0,0,.6)',
                        color: 'common.white',
                        '&:hover': { bgcolor: 'rgba(0,0,0,.8)' },
                      }}
                    >
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </Box>
                  <TextField
                    size="small"
                    placeholder="Describe it"
                    inputProps={{
                      'aria-label': `Description for ${m.type} ${i + 1}, read out to blind users`,
                    }}
                    value={m.alt}
                    onChange={(e) => c.setAlt(m.key, e.target.value)}
                  />
                </Box>
              ))}
              {c.media.length < POST_MAX_MEDIA && (
                <Button
                  variant="outlined"
                  color="inherit"
                  onClick={() => fileInput.current?.click()}
                  startIcon={<AddPhotoAlternateIcon />}
                  sx={{ height: 96, borderStyle: 'dashed', flexDirection: 'column', gap: 0.5 }}
                >
                  Photos / videos
                </Button>
              )}
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {c.media.length} of {POST_MAX_MEDIA} · Photos up to 10 MB · Videos MP4 or WebM, up to
              90 seconds
            </Typography>
          </Box>
        )}

        {mode.kind !== 'quote' && (
          <TextField
            label="YouTube or Vimeo link (optional)"
            value={c.embedUrl}
            onChange={(e) => c.setEmbedUrl(e.target.value)}
            error={c.embedInvalid}
            helperText={c.embedInvalid ? 'Only YouTube and Vimeo links can be added here.' : ' '}
            inputMode="url"
          />
        )}

        {categories.length > 0 && mode.kind !== 'quote' && (
          <TextField
            select
            label="Category (optional)"
            value={c.categoryId}
            onChange={(e) => c.setCategoryId(e.target.value)}
          >
            <MenuItem value="">None</MenuItem>
            {categories.map((cat) => (
              <MenuItem key={cat.id} value={cat.id}>
                {cat.name}
              </MenuItem>
            ))}
          </TextField>
        )}

        {c.identity !== 'sinnapi' && (c.hasVideo || c.status.data?.is_new_account) && (
          <Alert severity="info" variant="outlined">
            {c.hasVideo
              ? 'Posts with a video or link are checked by Sinnapi before everyone sees them, usually within a few hours.'
              : 'Your account is new, so your first posts are checked by Sinnapi before everyone sees them.'}
          </Alert>
        )}
        <Typography variant="body2" color="text.secondary">
          Don’t share phone numbers, emails or WhatsApp in posts. Talk to vendors in Messages, and
          pay only through Sinnapi.
        </Typography>
        {c.problem && (
          <Alert severity="error" onClose={() => c.setProblem(null)}>
            {c.problem}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} variant="outlined" color="inherit" disabled={c.pending}>
          Cancel
        </Button>
        <Button onClick={c.submit} variant="contained" disabled={!c.canSubmit}>
          {c.pending
            ? c.media.length
              ? 'Uploading…'
              : 'Posting…'
            : mode.kind === 'edit'
              ? 'Save'
              : 'Post'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
