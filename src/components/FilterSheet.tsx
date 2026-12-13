import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { radius, space, useTheme } from '../theme';
import { Btn, Chip, Label } from './ui';

export type FilterKey = 'category' | 'cuisine' | 'style' | 'main' | 'diet' | 'difficulty' | 'time';
export type Filters = Record<FilterKey, string[]>;
export const emptyFilters = (): Filters => ({ category: [], cuisine: [], style: [], main: [], diet: [], difficulty: [], time: [] });
export const countFilters = (f: Filters) => Object.values(f).reduce((n, a) => n + a.length, 0);

export const TITLES: Record<FilterKey, string> = {
  category: 'Category', cuisine: 'Cuisine / region', style: 'Cooking style', main: 'Main ingredient', diet: 'Diet', difficulty: 'Difficulty', time: 'Time',
};
export const TIME_OPTIONS = ['Under 15 min', 'Under 30 min', 'Under 60 min'];
export const timeMax = (label: string) => (label.includes('15') ? 15 : label.includes('30') ? 30 : 60);

export function FilterSheet({ visible, onClose, filters, setFilters, options, counts, total }: {
  visible: boolean; onClose: () => void; filters: Filters; setFilters: (f: Filters) => void;
  options: Record<FilterKey, string[]>; counts: (k: FilterKey, v: string) => number; total: number;
}) {
  const t = useTheme();
  const toggle = (k: FilterKey, v: string) => {
    const cur = filters[k];
    // time is single choice; everything else allows several
    const next = k === 'time' ? (cur.includes(v) ? [] : [v]) : cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    setFilters({ ...filters, [k]: next });
  };
  const keys = (Object.keys(TITLES) as FilterKey[]).filter((k) => options[k].length > 0);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close filters" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(30,20,50,0.45)', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: t.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.l, maxHeight: '88%', width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 22, fontWeight: '700' }}>Filters</Text>
            <Btn kind="plain" label="Clear all" onPress={() => setFilters(emptyFilters())} disabled={countFilters(filters) === 0} />
          </View>
          <Text style={{ color: t.mute }}>Pick as many as you like. Groups combine (Dessert AND Baking). Inside a group any match counts (Italian OR Thai). Diet tags must all match.</Text>
          <ScrollView style={{ marginTop: space.s }} keyboardShouldPersistTaps="handled">
            {keys.length === 0 ? <Text style={{ color: t.mute, marginTop: space.l }}>Add a few recipes with categories first, then filters appear here.</Text> : null}
            {keys.map((k) => (
              <View key={k}>
                <Label>{TITLES[k]}</Label>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
                  {options[k].map((v) => (
                    <Chip key={v} label={k === 'time' ? v : `${v} (${counts(k, v)})`} on={filters[k].includes(v)} onPress={() => toggle(k, v)} />
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
          <Btn label={`Show ${total} recipe${total === 1 ? '' : 's'}`} onPress={onClose} style={{ marginTop: space.l }} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
