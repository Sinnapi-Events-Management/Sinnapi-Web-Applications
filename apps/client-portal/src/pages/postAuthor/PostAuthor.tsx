import { AuthorPage } from '@sinnapi/ui/posts';
import { usePostAuthor, type PostAuthorRouteKind } from './hooks/usePostAuthor';

/** A person's, a business's or Sinnapi's posts, followers and following. */
export default function PostAuthor({ kind }: { kind: PostAuthorRouteKind }) {
  const { id } = usePostAuthor(kind);
  return <AuthorPage key={`${kind}:${id}`} kind={kind} id={id} />;
}
