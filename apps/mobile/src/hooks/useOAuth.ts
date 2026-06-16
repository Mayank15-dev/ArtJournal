import { useSSO } from '@clerk/clerk-expo';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect } from 'react';

// Required by Clerk OAuth so the auth session completes when the browser returns.
WebBrowser.maybeCompleteAuthSession();

type Strategy = 'oauth_google' | 'oauth_apple';

/**
 * Wraps Clerk's SSO flow for native OAuth. Requires the provider to be enabled
 * in the Clerk dashboard. On success Clerk activates the session and the route
 * guards redirect into the app.
 */
export function useOAuth() {
  const { startSSOFlow } = useSSO();

  // Warm the browser on Android for a faster first tap.
  useEffect(() => {
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  return useCallback(
    async (strategy: Strategy) => {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy,
        redirectUrl: Linking.createURL('/', { scheme: 'artjournal' }),
      });
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
      }
    },
    [startSSOFlow],
  );
}
