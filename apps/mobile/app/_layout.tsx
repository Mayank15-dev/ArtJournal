import { ClerkLoaded, ClerkProvider } from '@clerk/clerk-expo';
import { QueryClientProvider } from '@tanstack/react-query';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { publishableKey, tokenCache } from '@/lib/clerk';
import { queryClient } from '@/lib/query';

export default function RootLayout() {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <StatusBar style="light" />
          {/* ClerkLoaded gates rendering until the session is restored so the
              route groups don't flash the wrong screen on cold start (R5). */}
          <ClerkLoaded>
            <Slot />
          </ClerkLoaded>
        </SafeAreaProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}
