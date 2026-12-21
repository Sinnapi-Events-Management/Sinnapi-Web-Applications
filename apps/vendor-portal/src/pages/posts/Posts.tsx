import { PageTitle } from '@sinnapi/ui';
import { FeedPage } from '@sinnapi/ui/posts';

/**
 * The shared feed. Vendors still land on the dashboard; this is where they
 * show their work to clients and follow what other businesses post.
 */
export default function Posts() {
  return (
    <>
      <PageTitle
        title="Posts"
        subtitle="Show your work. Clients who follow your business see it first."
      />
      <FeedPage composerPlaceholder="Share photos or a video from your latest event…" />
    </>
  );
}
