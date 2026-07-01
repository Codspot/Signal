import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { AuthScreen } from '../../src/components/auth/AuthScreen';
import { useAuth } from '../../src/services/auth';

/**
 * Sign-in reachable AFTER choosing "Continue offline" (from Settings/Profile).
 * Renders the same auth UI as a pushed screen; on success it returns to the
 * game, and "Continue offline" just goes back.
 */
export default function SignInScreen() {
  const router = useRouter();
  const { session } = useAuth();

  useEffect(() => {
    if (session) router.replace('/(game)');
  }, [session, router]);

  return <AuthScreen onSkip={() => router.back()} />;
}
