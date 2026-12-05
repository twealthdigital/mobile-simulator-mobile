import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BrowserProvider } from '../src/context/BrowserContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <BrowserProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#07080c' },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen
            name="tabs"
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
            }}
          />
          <Stack.Screen
            name="settings"
            options={{
              presentation: 'card',
              headerShown: true,
              title: 'Browser Settings',
              headerStyle: { backgroundColor: '#0c0e14' },
              headerTintColor: '#f4f4f5',
            }}
          />
          <Stack.Screen
            name="library"
            options={{
              presentation: 'card',
              headerShown: true,
              title: 'Bookmarks & History',
              headerStyle: { backgroundColor: '#0c0e14' },
              headerTintColor: '#f4f4f5',
            }}
          />
        </Stack>
      </BrowserProvider>
    </SafeAreaProvider>
  );
}
