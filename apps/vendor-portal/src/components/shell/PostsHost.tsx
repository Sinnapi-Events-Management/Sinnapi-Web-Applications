import type { ReactNode } from 'react';
import { PostsProvider } from '@sinnapi/ui/posts';
import { supabase } from '@/lib/supabase';
import { POSTS_LINKS } from '@/lib/postsLinks';
import { useAuth } from '@/auth/AuthProvider';

/**
 * Mounts the shared posts kit for the whole signed-in shell (the feed, and
 * Settings → Blocked accounts). A vendor posts as their business unless they
 * pick their own name in the composer.
 */
export default function PostsHost({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <>{children}</>;
  return (
    <PostsProvider
      client={supabase}
      viewerId={user.id}
      portal="vendor"
      defaultIdentity="vendor"
      links={POSTS_LINKS}
    >
      {children}
    </PostsProvider>
  );
}
