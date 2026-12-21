import { useAuth } from '@/auth/AuthProvider';

export function useSignIn() {
  const { session, loading } = useAuth();
  const redirectHome = !loading && !!session;

  return { redirectHome };
}
