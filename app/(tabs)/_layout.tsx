import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { useTheme } from '../../src/theme';

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: t.accent, tabBarInactiveTintColor: t.mute, tabBarStyle: { backgroundColor: t.card, borderTopColor: t.line }, sceneStyle: { backgroundColor: t.bg } }}>
      <Tabs.Screen name="index" options={{ title: 'Recipes', tabBarIcon: ({ color, size }) => <Ionicons name="book-outline" size={size} color={color as string} /> }} />
      <Tabs.Screen name="shopping" options={{ title: 'Shopping', tabBarIcon: ({ color, size }) => <Ionicons name="cart-outline" size={size} color={color as string} /> }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: ({ color, size }) => <Ionicons name="ellipsis-horizontal-circle-outline" size={size} color={color as string} /> }} />
    </Tabs>
  );
}
