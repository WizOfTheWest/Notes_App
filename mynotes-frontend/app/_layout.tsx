// mynotes-frontend/app/_layout.tsx

import { Stack, useRouter, useSegments } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, SafeAreaView, Text } from 'react-native';
import { AuthProvider, useAuth } from './AuthContext';
import './globals.css';

const AppLayout = () => {
  const { isLoggedIn, isReady } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isReady) {
      return;
    }
    // check if user in auth group
    const inAuthGroup = segments[0] === '(auth)';

    // If user not got access token and not currently on an auth page, redirect to login 
    if (!isLoggedIn && !inAuthGroup) {
      router.replace('/(auth)/login');
      // otherwise, redirect to home page
    } else if (isLoggedIn && inAuthGroup) {
      router.replace('/');
    }
  }, [isLoggedIn, isReady, segments, router]);

  if (!isReady) {
    return (
      <SafeAreaView className="flex-1 justify-center items-center bg-gray-100">
        <ActivityIndicator size="large" color="#4a90e2" />
        <Text className="mt-2 text-gray-600">Loading...</Text>
      </SafeAreaView>
    );
  }

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="notes/[note]" options={{ headerShown: false }} />
    </Stack>
  );
};

export default function RootLayout() {
  return (
    <AuthProvider>
      <AppLayout />
    </AuthProvider>
  );
}