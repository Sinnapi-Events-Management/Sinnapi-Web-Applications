import type { ReactNode } from 'react';
import { PostsProvider } from '@sinnapi/ui/posts';
import { supabase } from '@/lib/supabase';
import { POSTS_LINKS } from '@/lib/postsLinks';
import { useAuth } from '@/auth/AuthProvider';

/**
 * Mounts the shared posts kit for the admin shell: the moderation console
 * renders posts with it, and "Post as Sinnapi" writes through it. Admins
 * post as Sinnapi, never as themselves.
 */
export default function PostsHost({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <>{children}</>;
  return (
    <PostsProvider
      client={supabase}
      viewerId={user.id}
      portal="admin"
      defaultIdentity="sinnapi"
      links={POSTS_LINKS}
    >
      {children}
    </PostsProvider>
  );
}
