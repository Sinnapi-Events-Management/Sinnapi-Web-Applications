'use client';
import { useState } from 'react';
import { Box, ButtonBase, IconButton, Paper } from '@mui/material';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined';
import { PostAvatar } from '../atoms/PostAvatar';
import { usePostingStatus } from '../hooks/postsApi';
import { usePostsContext } from '../PostsProvider';
import { PostComposerDialog, type PostCategoryOption } from './PostComposerDialog';

/** The "Share an idea…" box at the top of the feed. Opens the composer. */
export function PostComposerLauncher({
  categories,
  placeholder = 'Share an idea, a photo or a video from your event…',
}: {
  categories?: PostCategoryOption[];
  placeholder?: string;
}) {
  const { defaultIdentity } = usePostsContext();
  const status = usePostingStatus();
  const [open, setOpen] = useState(false);
  const me =
    status.data?.identities.find((a) => a.kind === defaultIdentity) ?? status.data?.identities[0];
  if (status.data && status.data.identities.length === 0) return null;

  return (
    <>
      <Paper
        variant="outlined"
        sx={{ borderRadius: 3.5, p: 2, display: 'flex', gap: 1.5, alignItems: 'center' }}
      >
        {me && <PostAvatar author={me} size={44} />}
        <ButtonBase
          onClick={() => setOpen(true)}
          sx={{
            flex: 1,
            minHeight: 48,
            justifyContent: 'flex-start',
            px: 2.25,
            borderRadius: 999,
            border: 1,
            borderColor: 'divider',
            bgcolor: 'background.default',
            color: 'text.secondary',
            fontSize: '1.1rem',
            textAlign: 'left',
          }}
        >
          {placeholder}
        </ButtonBase>
        <Box sx={{ display: { xs: 'none', sm: 'flex' } }}>
          <IconButton
            aria-label="Add photos"
            onClick={() => setOpen(true)}
            sx={{ color: 'success.main' }}
          >
            <AddPhotoAlternateIcon />
          </IconButton>
          <IconButton
            aria-label="Add a video"
            onClick={() => setOpen(true)}
            sx={{ color: 'warning.dark' }}
          >
            <VideocamOutlinedIcon />
          </IconButton>
        </Box>
      </Paper>
      {open && <PostComposerDialog open categories={categories} onClose={() => setOpen(false)} />}
    </>
  );
}
