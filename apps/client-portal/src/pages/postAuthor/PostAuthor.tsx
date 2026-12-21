import { Navigate, useSearchParams } from 'react-router-dom';
import { AuthorPage } from '@sinnapi/ui/posts';
import { vendorProfilePath } from '@/lib/postsLinks';
import { usePostAuthor, type PostAuthorRouteKind } from './hooks/usePostAuthor';

/**
 * A person's, a business's or Sinnapi's posts, followers and following.
 *
 * A business with a public profile has one home, its Discover page, so this
 * page forwards there (to its Posts tab). Old links, notifications and shared
 * URLs all land in the same place. The followers list is the exception: the
 * profile links here with ?tab=followers, so that view stays.
 */
export default function PostAuthor({ kind }: { kind: PostAuthorRouteKind }) {
  const { id, profile } = usePostAuthor(kind);
  const [params] = useSearchParams();
  const mayForward = kind === 'vendor' && params.get('tab') !== 'followers';
  // Hold the page until we know, so it doesn't flash the posts page first.
  if (mayForward && profile.isLoading) return null;
  const profilePath = mayForward && profile.data ? vendorProfilePath(profile.data.author) : null;
  if (profilePath) return <Navigate to={`${profilePath}?tab=posts`} replace />;
  return <AuthorPage key={`${kind}:${id}`} kind={kind} id={id} />;
}
