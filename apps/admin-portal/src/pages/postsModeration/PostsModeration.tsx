import { Box, Button, PageTitle, Tab, Tabs } from '@sinnapi/ui';
import EditIcon from '@mui/icons-material/Edit';
import { PostComposerDialog } from '@sinnapi/ui/posts';
import { usePostsModeration } from './hooks/usePostsModeration';
import { POST_TAB_FILTER, TAB_EMPTY } from './schema';
import PostQueue from './components/organisms/PostQueue';
import CommentQueue from './components/organisms/CommentQueue';
import RestrictionsPanel from './components/organisms/RestrictionsPanel';
import WordListPanel from './components/organisms/WordListPanel';

/**
 * Posts moderation. Held posts (the content check, new accounts, video and
 * links) and hidden ones (5 reports) wait in "Needs review" until a moderator
 * re-publishes or removes them; admins are alerted at the first report.
 */
export default function PostsModeration() {
  const m = usePostsModeration();
  const filter = POST_TAB_FILTER[m.tab];

  return (
    <>
      <PageTitle
        title="Posts moderation"
        subtitle="Held and hidden posts wait here until you re-publish or remove them. Posts hide themselves at 5 reports; you are alerted at the first."
        action={
          m.canPublish && (
            <Button
              variant="contained"
              color="secondary"
              disableElevation
              startIcon={<EditIcon />}
              onClick={m.openComposer}
              sx={{ minHeight: 48, fontWeight: 700, flex: 'none' }}
            >
              Post as Sinnapi
            </Button>
          )
        }
      />
      <Tabs
        value={m.tab}
        onChange={(_, v) => m.setTab(v)}
        variant="scrollable"
        allowScrollButtonsMobile
        aria-label="Moderation queues"
        textColor="inherit"
        TabIndicatorProps={{ sx: { bgcolor: 'secondary.dark', height: 3 } }}
        sx={{ borderBottom: 1, borderColor: 'divider', mb: 2.5 }}
      >
        {m.tabs.map((t) => (
          <Tab
            key={t.value}
            value={t.value}
            label={t.label}
            sx={{ minHeight: 48, fontWeight: 700, textTransform: 'none', fontSize: '1.05rem' }}
          />
        ))}
      </Tabs>

      <Box role="tabpanel" aria-label={m.tabs.find((t) => t.value === m.tab)?.label}>
        {filter && (
          <PostQueue
            key={m.tab}
            filter={filter}
            searchable={m.tab === 'all' || m.tab === 'removed'}
            empty={TAB_EMPTY[m.tab]}
            canRestrict={m.canRestrict}
            onDecided={m.done}
          />
        )}
        {m.tab === 'comments' && (
          <CommentQueue empty={TAB_EMPTY.comments} canRestrict={m.canRestrict} onDecided={m.done} />
        )}
        {m.tab === 'restrictions' && (
          <RestrictionsPanel
            empty={TAB_EMPTY.restrictions}
            canLift={m.canRestrict}
            onDone={m.done}
          />
        )}
        {m.tab === 'words' && <WordListPanel onDone={m.done} />}
      </Box>

      {m.composing && (
        <PostComposerDialog
          open
          onClose={m.closeComposer}
          onPosted={() => m.done('Posted as Sinnapi.')}
        />
      )}
    </>
  );
}
