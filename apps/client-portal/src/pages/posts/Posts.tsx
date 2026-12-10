import { PageTitle } from '@sinnapi/ui';
import { FeedPage } from '@sinnapi/ui/posts';

/**
 * The client's landing page: what people and businesses on Sinnapi are
 * sharing from their events. Everything below the title is the shared feed
 * the vendor and admin portals render too.
 */
export default function Posts() {
  return (
    <>
      <PageTitle title="Posts" subtitle="Ideas, photos and videos from events around you." />
      <FeedPage />
    </>
  );
}
