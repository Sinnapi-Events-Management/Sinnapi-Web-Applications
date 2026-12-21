import type { ReactNode } from 'react';
import { PostsProvider } from '@sinnapi/ui/posts';
import { supabase } from '@/lib/supabase';
import { POSTS_LINKS } from '@/lib/postsLinks';
import { useAuth } from '@/auth/AuthProvider';

/**
 * Mounts the shared posts kit for the whole signed-in shell, not just the
 * feed: Settings lists blocked accounts and the dashboard can show posts, and
 * both read the same provider. A client always posts as themselves.
 */
export default function PostsHost({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <>{children}</>;
  return (
    <PostsProvider
      client={supabase}
      viewerId={user.id}
      portal="client"
      defaultIdentity="person"
      links={POSTS_LINKS}
    >
      {children}
    </PostsProvider>
  );
}
