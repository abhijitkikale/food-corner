import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Ing, parseLines, suggestNames, UNIT_GROUPS } from '../lib/ingredients';
import { radius, space, useTheme } from '../theme';
import { Btn, Chip, Input, Label } from './ui';

export function UnitSheet({ visible, value, onPick, onClose }: { visible: boolean; value: string; onPick: (u: string) => void; onClose: () => void }) {
  const t = useTheme();
  const [custom, setCustom] = useState('');
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(30,20,50,0.45)', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: t.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.l, maxHeight: '80%' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 20, fontWeight: '700' }}>Unit of measurement</Text>
            <Btn kind="plain" label="Done" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Chip label="No unit" on={!value} onPress={() => { onPick(''); onClose(); }} />
            {UNIT_GROUPS.map((g) => (
              <View key={g.title}>
                <Label>{g.title}</Label>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
                  {g.units.map((u) => <Chip key={u} label={u} on={value === u} onPress={() => { onPick(u); onClose(); }} />)}
                </View>
              </View>
            ))}
            <Label>Something else (any word, in any language)</Label>
            <View style={{ flexDirection: 'row', gap: space.s }}>
              <Input style={{ flex: 1 }} value={custom} onChangeText={setCustom} placeholder="e.g. मूठभर, dabba, sheet" maxLength={24} />
              <Btn label="Use" onPress={() => { if (custom.trim()) { onPick(custom.trim()); setCustom(''); onClose(); } }} />
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function IngredientEditor({ items, onChange }: { items: Ing[]; onChange: (v: Ing[]) => void }) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const [unitRow, setUnitRow] = useState<number | null>(null);
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [bulk, setBulk] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const upd = (i: number, p: Partial<Ing>) => onChange(items.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const del = (i: number) => onChange(items.filter((_, k) => k !== i));
  const wide = width >= 480;

  const toggleLang = (i: number) => {
    const next = !open[i];
    setOpen((o) => ({ ...o, [i]: next }));
    const it = items[i];
    if (next && !it.mr && !it.hi) {
      const s = suggestNames(it.n);
      if (s) upd(i, { mr: s.mr, hi: s.hi });
    }
  };

  return (
    <View>
      {items.map((it, i) => (
        <View key={i} style={{ backgroundColor: t.card, borderRadius: radius.l, padding: space.m, marginBottom: space.s, borderWidth: 1, borderColor: t.line }}>
          <View style={{ flexDirection: 'row', gap: space.s, alignItems: 'center' }}>
            <TextInput
              accessibilityLabel={`Quantity for ingredient ${i + 1}`}
              value={it.q} onChangeText={(v) => upd(i, { q: v.slice(0, 20) })} placeholder="Qty" placeholderTextColor={t.mute}
              keyboardType="numbers-and-punctuation"
              style={{ width: 64, minHeight: 48, borderWidth: 1, borderColor: t.line, borderRadius: radius.m, paddingHorizontal: space.s, textAlign: 'center', color: t.ink, fontSize: 16, backgroundColor: t.bg }}
            />
            <Pressable
              accessibilityRole="button" accessibilityLabel={`Unit: ${it.u || 'none'}. Change`}
              onPress={() => setUnitRow(i)}
              style={{ minWidth: 88, minHeight: 48, borderWidth: 1, borderColor: t.line, borderRadius: radius.m, paddingHorizontal: space.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4, backgroundColor: t.bg }}>
              <Text style={{ color: it.u ? t.ink : t.mute, fontSize: 16 }}>{it.u || 'unit'}</Text>
              <Ionicons name="chevron-down" size={16} color={t.mute} />
            </Pressable>
            {wide ? (
              <TextInput accessibilityLabel={`Ingredient ${i + 1} name`} value={it.n} onChangeText={(v) => upd(i, { n: v.slice(0, 200) })} placeholder="Ingredient" placeholderTextColor={t.mute}
                style={{ flex: 1, minHeight: 48, borderWidth: 1, borderColor: t.line, borderRadius: radius.m, paddingHorizontal: space.m, color: t.ink, fontSize: 16, backgroundColor: t.bg }} />
            ) : <View style={{ flex: 1 }} />}
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove ingredient ${i + 1}`} onPress={() => del(i)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close-circle-outline" size={24} color={t.mute} />
            </Pressable>
          </View>
          {!wide ? (
            <TextInput accessibilityLabel={`Ingredient ${i + 1} name`} value={it.n} onChangeText={(v) => upd(i, { n: v.slice(0, 200) })} placeholder="Ingredient name" placeholderTextColor={t.mute}
              style={{ marginTop: space.s, minHeight: 48, borderWidth: 1, borderColor: t.line, borderRadius: radius.m, paddingHorizontal: space.m, color: t.ink, fontSize: 16, backgroundColor: t.bg }} />
          ) : null}
          <Pressable accessibilityRole="button" onPress={() => toggleLang(i)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="language-outline" size={18} color={t.accent} />
            <Text style={{ color: t.accent, fontWeight: '600' }}>
              {open[i] ? 'Hide Marathi / Hindi' : it.mr || it.hi ? `मराठी / हिन्दी: ${[it.mr, it.hi].filter(Boolean).join(' · ')}` : 'Add Marathi / Hindi name'}
            </Text>
          </Pressable>
          {open[i] ? (
            <View style={{ gap: space.s }}>
              <TextInput accessibilityLabel="Marathi name" value={it.mr || ''} onChangeText={(v) => upd(i, { mr: v.slice(0, 200) })} placeholder="मराठी नाव (Marathi)" placeholderTextColor={t.mute}
                style={{ minHeight: 48, borderWidth: 1, borderColor: t.line, borderRadius: radius.m, paddingHorizontal: space.m, color: t.ink, fontSize: 16, backgroundColor: t.bg }} />
              <TextInput accessibilityLabel="Hindi name" value={it.hi || ''} onChangeText={(v) => upd(i, { hi: v.slice(0, 200) })} placeholder="हिन्दी नाम (Hindi)" placeholderTextColor={t.mute}
                style={{ minHeight: 48, borderWidth: 1, borderColor: t.line, borderRadius: radius.m, paddingHorizontal: space.m, color: t.ink, fontSize: 16, backgroundColor: t.bg }} />
              <Btn kind="plain" icon="sparkles-outline" label="Suggest from English name" style={{ alignSelf: 'flex-start' }} onPress={() => { const s = suggestNames(it.n); if (s) upd(i, { mr: s.mr, hi: s.hi }); }} />
            </View>
          ) : null}
        </View>
      ))}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
        <Btn kind="outline" icon="add" label="Add ingredient" onPress={() => onChange([...items, { q: '', u: '', n: '' }])} />
        <Btn kind="outline" icon="clipboard-outline" label={showBulk ? 'Close paste box' : 'Paste a list'} onPress={() => setShowBulk(!showBulk)} />
      </View>
      {showBulk ? (
        <View style={{ marginTop: space.s }}>
          <Input multiline value={bulk} onChangeText={setBulk} placeholder={'One per line, e.g.\n2 cups flour\n250 g paneer\n1 1/2 tsp salt'} style={{ minHeight: 100 }} />
          <Btn label="Add these ingredients" style={{ marginTop: space.s }} onPress={() => { onChange([...items, ...parseLines(bulk)]); setBulk(''); setShowBulk(false); }} />
        </View>
      ) : null}

      <UnitSheet visible={unitRow !== null} value={unitRow !== null ? items[unitRow]?.u ?? '' : ''} onPick={(u) => unitRow !== null && upd(unitRow, { u })} onClose={() => setUnitRow(null)} />
    </View>
  );
}
