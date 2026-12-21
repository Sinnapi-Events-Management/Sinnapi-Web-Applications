import { useAuth } from '@/auth/AuthProvider';

export function useSignUp() {
  const { session, loading } = useAuth();
  const redirectHome = !loading && !!session;

  return { redirectHome };
}
