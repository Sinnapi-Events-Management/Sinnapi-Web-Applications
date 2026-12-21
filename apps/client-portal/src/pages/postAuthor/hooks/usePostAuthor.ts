import { useParams } from 'react-router-dom';
import { useBreadcrumbTitle } from '@sinnapi/ui/router';
import { useAuthorProfile } from '@sinnapi/ui/posts';

export type PostAuthorRouteKind = 'person' | 'vendor' | 'sinnapi';

/** `/posts/people/:id`, `/posts/businesses/:id` and `/posts/sinnapi` share one page. */
export function usePostAuthor(kind: PostAuthorRouteKind) {
  const { id: param } = useParams();
  const id = kind === 'sinnapi' ? null : (param ?? null);
  const profile = useAuthorProfile(kind, id);
  useBreadcrumbTitle(profile.data?.author.name);
  return { kind, id, profile };
}
