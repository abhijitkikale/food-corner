import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useSyncExternalStore } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { applyUpdate, startUpdates, subscribe, updateReady } from '../src/lib/update';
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

function UpdateBar() {
  const ready = useSyncExternalStore(subscribe, updateReady, () => false);
  const t = useTheme();
  const { top } = useSafeAreaInsets();
  if (!ready) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ position: 'absolute', left: space.l, right: space.l, top: top + 8, backgroundColor: t.ink, borderRadius: radius.m, paddingVertical: space.s, paddingHorizontal: space.m, flexDirection: 'row', alignItems: 'center', gap: space.m, alignSelf: 'center', maxWidth: 560 }}>
      <Text style={{ color: t.bg, flex: 1 }}>A new version is ready</Text>
      <Pressable accessibilityRole="button" onPress={applyUpdate} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ color: t.accentSoft, fontWeight: '700' }}>Update</Text>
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
      <UpdateBar />
    </>
  );
}

export default function Root() {
  // Web only: a service worker makes the app installable (Chrome / Android "Install app") and lets it open offline.
  // New versions are offered with an "Update" bar instead of switching silently.
  useEffect(() => {
    if (Platform.OS === 'web') startUpdates();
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
