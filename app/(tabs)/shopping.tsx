import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Btn, Check, Input } from '../../src/components/ui';
import { useStore } from '../../src/store';
import { serif, space, useTheme } from '../../src/theme';

export default function Shopping() {
  const t = useTheme();
  const { shop, addShop, toggleShop, removeShop, clearDone } = useStore();
  const [v, setV] = useState('');
  const add = () => { if (v.trim()) { addShop([v]); setV(''); } };
  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <Banner tint={t.sky}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text accessibilityRole="header" style={{ fontFamily: serif, fontSize: 32, fontWeight: '700', color: t.ink }}>Shopping</Text>
          {shop.some((x) => x.d) ? <Btn kind="plain" label="Clear ticked" onPress={clearDone} /> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: space.s, marginTop: space.s }}>
          <Input style={{ flex: 1 }} value={v} onChangeText={setV} placeholder="Add an item" onSubmitEditing={add} returnKeyType="done" />
          <Btn label="Add" onPress={add} />
        </View>
      </Banner>
      <FlatList
        data={shop}
        keyExtractor={(x, i) => x.t + i}
        contentContainerStyle={{ paddingHorizontal: space.l, paddingTop: space.m, paddingBottom: 40 }}
        ListEmptyComponent={<Text style={{ color: t.mute, marginTop: space.xl, textAlign: 'center' }}>Nothing yet. Open a recipe and tap “Add to shopping list”.</Text>}
        renderItem={({ item, index }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}><Check label={item.t} sub={item.from} on={item.d} onPress={() => toggleShop(index)} /></View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.t}`} onPress={() => removeShop(index)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="trash-outline" size={20} color={t.mute} />
            </Pressable>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
