'use client';
import { Box, Button, Dialog, DialogContent, DialogTitle, Typography } from '@mui/material';
import LinkIcon from '@mui/icons-material/Link';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import IosShareIcon from '@mui/icons-material/IosShare';
import EditNoteIcon from '@mui/icons-material/EditNote';
import { usePostsContext } from '../PostsProvider';
import type { Post } from '../types';

/**
 * Copy link, WhatsApp, or the phone's own share sheet. A shared post needs a
 * Sinnapi account to open (posts are for signed-in users only), and the copy
 * says so, so nobody is surprised at the sign-in screen.
 */
export function ShareDialog({
  open,
  post,
  onClose,
  onQuote,
}: {
  open: boolean;
  post: Post;
  onClose: () => void;
  onQuote?: () => void;
}) {
  const { links, notify } = usePostsContext();
  const url = links.shareUrl(post.id);
  const text = `${post.author.name} on Sinnapi`;
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      notify.success('Link copied.');
      onClose();
    } catch {
      notify.error('Could not copy the link. Select it and copy it yourself.');
    }
  };

  const native = async () => {
    try {
      await navigator.share({ title: text, url });
      onClose();
    } catch {
      // Cancelled by the person: nothing to say.
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="share-title">
      <DialogTitle id="share-title">Share</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: 1,
          }}
        >
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<LinkIcon />}
            onClick={copy}
            sx={{ minHeight: 48 }}
          >
            Copy link
          </Button>
          <Button
            variant="outlined"
            color="success"
            startIcon={<WhatsAppIcon />}
            component="a"
            href={`https://wa.me/?text=${encodeURIComponent(`${text}: ${url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            sx={{ minHeight: 48 }}
          >
            WhatsApp
          </Button>
          {canNativeShare && (
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<IosShareIcon />}
              onClick={native}
              sx={{ minHeight: 48 }}
            >
              More…
            </Button>
          )}
        </Box>
        {onQuote && (
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<EditNoteIcon />}
            onClick={() => {
              onClose();
              onQuote();
            }}
            sx={{ minHeight: 48, justifyContent: 'flex-start' }}
          >
            Repost with your thoughts
          </Button>
        )}
        <Typography variant="body2" color="text.secondary">
          People need a Sinnapi account to open a shared post. New visitors are asked to sign in
          first.
        </Typography>
      </DialogContent>
    </Dialog>
  );
}
