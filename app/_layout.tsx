import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from '../src/store';
import { radius, space, useTheme } from '../src/theme';

function UndoBar() {
  const { lastDeleted, undoDelete, dismissUndo } = useStore();
  const t = useTheme();
  const { bottom } = useSafeAreaInsets();
  if (!lastDeleted) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ position: 'absolute', left: space.l, right: space.l, bottom: bottom + 70, backgroundColor: t.ink, borderRadius: radius.m, padding: space.m, flexDirection: 'row', alignItems: 'center', gap: space.m }}>
      <Text numberOfLines={1} style={{ color: t.bg, flex: 1 }}>Deleted “{lastDeleted.title}”</Text>
      <Pressable accessibilityRole="button" onPress={undoDelete} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: t.accentSoft, fontWeight: '700' }}>Undo</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={dismissUndo} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: t.bg }}>✕</Text>
      </Pressable>
    </View>
  );
}

function Shell() {
  const t = useTheme();
  return (
    <>
      <Stack screenOptions={{ headerStyle: { backgroundColor: t.bg }, headerTintColor: t.accent, headerTitleStyle: { color: t.ink }, contentStyle: { backgroundColor: t.bg }, headerShadowVisible: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="recipe/[id]" options={{ title: '' }} />
        <Stack.Screen name="edit" options={{ presentation: 'modal', title: 'Recipe' }} />
        <Stack.Screen name="s" options={{ headerShown: false }} />
      </Stack>
      <UndoBar />
    </>
  );
}

export default function Root() {
  // Web only: a service worker makes the app installable (Chrome / Android "Install app") and lets it open offline.
  useEffect(() => {
    if (Platform.OS === 'web' && 'serviceWorker' in navigator) {
      const hadWorker = !!navigator.serviceWorker.controller;
      let reloaded = false;
      // A new version took over while the app was open: reload once so the newest screens appear (not on the very first visit).
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadWorker && !reloaded) { reloaded = true; window.location.reload(); }
      });
      navigator.serviceWorker.register('/food-corner/sw.js', { scope: '/food-corner/' }).then((reg) => reg.update()).catch(() => {});
    }
  }, []);
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="auto" />
        <Shell />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
