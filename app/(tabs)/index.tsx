import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { emptyFilters, FilterKey, Filters, FilterSheet, countFilters, timeMax, TIME_OPTIONS } from '../../src/components/FilterSheet';
import { Banner, Btn, Chip, Input, Label, Pill } from '../../src/components/ui';
import { matchIngredients, MAX_PANTRY } from '../../src/lib/pantry';
import { DIETS } from '../../src/lib/presets';
import { pickPhoto } from '../../src/lib/photo';
import { sourceOf, thumbOf } from '../../src/lib/youtube';
import { useStore } from '../../src/store';
import { radius, serif, space, tintFor, useTheme } from '../../src/theme';
import { Recipe } from '../../src/types';

const DIMS: FilterKey[] = ['category', 'cuisine', 'style', 'main', 'diet', 'difficulty', 'time'];

export default function Recipes() {
  const t = useTheme();
  const { recipes, ready, profile, setProfile } = useStore();
  const { width } = useWindowDimensions();
  const cols = width > 1000 ? 3 : width > 640 ? 2 : 1;
  const [q, setQ] = useState('');
  const [fav, setFav] = useState(false);
  const [f, setF] = useState<Filters>(emptyFilters());
  const [sheet, setSheet] = useState(false);
  const [pantry, setPantry] = useState<string[]>([]); // 2-3 ingredients she has at home
  const [pantryOpen, setPantryOpen] = useState(false);

  const matches = (r: Recipe, flt: Filters, skip?: FilterKey) =>
    DIMS.every((k) => {
      if (k === skip) return true;
      const sel = flt[k];
      if (!sel.length) return true;
      if (k === 'diet') return sel.every((d) => r.diet.includes(d)); // diet tags must all match
      if (k === 'time') return r.time > 0 && r.time <= timeMax(sel[0]);
      return sel.includes(r[k] as string);
    });

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const out = recipes
      .filter((r) => (!fav || r.fav) && matches(r, f))
      .filter((r) => {
        if (!words.length) return true;
        const names = r.items.map((i) => `${i.n} ${i.mr || ''} ${i.hi || ''}`).join(' ');
        const hay = [r.title, r.category, r.cuisine, r.style, r.main, names, r.notes, r.from, r.tags.join(' '), r.diet.join(' ')].join(' ').toLowerCase();
        return words.every((w) => hay.includes(w));
      })
      .map((r) => ({ r, hit: pantry.length ? matchIngredients(r, pantry).count : 0 }))
      .filter((x) => !pantry.length || x.hit > 0);
    // recipes that use every chosen ingredient first, then those that use some
    return out.sort((a, b) => b.hit - a.hit || b.r.added - a.r.added);
  }, [recipes, q, fav, f, pantry]);
  const allUsed = pantry.length ? list.filter((x) => x.hit === pantry.length).length : 0;

  const options = useMemo(() => {
    const used = (k: 'category' | 'cuisine' | 'style' | 'main' | 'difficulty') => [...new Set(recipes.map((r) => r[k]).filter(Boolean))].sort();
    return {
      category: used('category'), cuisine: used('cuisine'), style: used('style'), main: used('main'),
      diet: DIETS.filter((d) => recipes.some((r) => r.diet.includes(d))),
      difficulty: ['Easy', 'Medium', 'Hard'].filter((d) => recipes.some((r) => r.difficulty === d)),
      time: recipes.some((r) => r.time > 0) ? TIME_OPTIONS : [],
    } as Record<FilterKey, string[]>;
  }, [recipes]);
  // counts show what you would get by adding that option to the other active filters
  const counts = (k: FilterKey, v: string) => recipes.filter((r) => matches(r, f, k) && (k === 'diet' ? r.diet.includes(v) : (r[k as 'category'] as string) === v)).length;

  const active = DIMS.flatMap((k) => f[k].map((v) => ({ k, v })));
  const remove = (k: FilterKey, v: string) => setF((c) => ({ ...c, [k]: c[k].filter((x) => x !== v) }));
  const nActive = countFilters(f) + (fav ? 1 : 0) + (pantry.length ? 1 : 0);

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <Banner tint={t.rose}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={profile.photo ? 'Change your photo' : 'Add your photo'}
            onPress={async () => { const p = await pickPhoto(); if (p) setProfile({ photo: p }); }}
            style={({ pressed }) => [s.avatarRing, { borderColor: t.accent, opacity: pressed ? 0.8 : 1 }]}>
            {profile.photo ? (
              <Image source={{ uri: profile.photo }} style={s.avatar} contentFit="cover" accessibilityIgnoresInvertColors />
            ) : (
              <View style={[s.avatar, { backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }]}>
                <Ionicons name="camera-outline" size={26} color={t.accent} />
              </View>
            )}
          </Pressable>
          <View style={{ flex: 1 }}>
            {profile.name ? <Text style={{ color: t.ink, fontSize: 14, fontWeight: '600', letterSpacing: 0.4 }}>{`${profile.name}’s`.toUpperCase()}</Text> : null}
            <Text accessibilityRole="header" style={{ fontFamily: serif, fontSize: 32, lineHeight: 38, fontWeight: '700', color: t.ink }}>Food Corner</Text>
          </View>
        </View>
        <View style={[s.search, { backgroundColor: '#FFFFFF', borderColor: 'transparent' }]}>
          <Ionicons name="search" size={18} color="#5E5578" />
          <TextInput value={q} onChangeText={setQ} placeholder="Search recipes, ingredients, tags" placeholderTextColor="#5E5578" style={{ flex: 1, color: '#2B2140', fontSize: 16, minHeight: 44 }} returnKeyType="search" autoCorrect={false} />
        </View>
      </Banner>
      {recipes.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, minHeight: 68 }} contentContainerStyle={{ gap: space.s, paddingHorizontal: space.l, paddingVertical: space.m, alignItems: 'center' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Filters, ${nActive} active`}
            onPress={() => setSheet(true)}
            style={({ pressed }) => [{ minHeight: 36, paddingHorizontal: space.m, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.accent, opacity: pressed ? 0.8 : 1 }]}>
            <Ionicons name="options-outline" size={18} color={t.onAccent} />
            <Text style={{ color: t.onAccent, fontWeight: '700' }}>Filters{nActive ? ` · ${nActive}` : ''}</Text>
          </Pressable>
          <Chip label={pantry.length ? `Cook with: ${pantry.join(' + ')}` : 'Cook with…'} on={pantry.length > 0} onPress={() => setPantryOpen(true)} />
          <Chip label="★ Favourites" on={fav} onPress={() => setFav(!fav)} />
          {active.map(({ k, v }) => <Chip key={k + v} on label={`${v}  ✕`} onPress={() => remove(k, v)} />)}
          {nActive > 0 ? <Chip label="Clear all" onPress={() => { setF(emptyFilters()); setFav(false); setPantry([]); }} /> : null}
        </ScrollView>
      )}

      {ready && recipes.length === 0 ? (
        <View style={s.empty}>
          <Text style={{ fontFamily: serif, fontSize: 22, color: t.ink, textAlign: 'center' }}>Your cookbook is empty</Text>
          <Text style={{ color: t.mute, textAlign: 'center', marginVertical: space.m }}>Paste a link from YouTube, Facebook or Instagram and it will live here.</Text>
          <Btn label="Add your first recipe" icon="add" onPress={() => router.push('/edit')} />
        </View>
      ) : (
        <FlatList
          key={cols}
          data={list}
          numColumns={cols}
          keyExtractor={(x) => x.r.id}
          contentContainerStyle={{ padding: space.l, paddingBottom: 100, gap: space.m }}
          columnWrapperStyle={cols > 1 ? { gap: space.m } : undefined}
          ListEmptyComponent={<Text style={{ color: t.mute, textAlign: 'center', marginTop: space.xl }}>No recipes match.</Text>}
          renderItem={({ item }) => <Card r={item.r} hint={pantry.length > 1 && item.hit < pantry.length ? `Uses ${item.hit} of ${pantry.length}` : pantry.length ? 'Uses all' : ''} />}
        />
      )}

      <FilterSheet visible={sheet} onClose={() => setSheet(false)} filters={f} setFilters={setF} options={options} counts={counts} total={list.length} />
      <PantrySheet visible={pantryOpen} onClose={() => setPantryOpen(false)} value={pantry} onChange={setPantry} suggestions={options.main} allUsed={allUsed} found={list.length} />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add recipe"
        onPress={() => router.push('/edit')}
        style={({ pressed }) => [s.fab, { backgroundColor: t.accent, transform: [{ scale: pressed ? 0.95 : 1 }] }]}>
        <Ionicons name="add" size={30} color={t.onAccent} />
      </Pressable>
    </SafeAreaView>
  );
}

function Card({ r, hint }: { r: Recipe; hint?: string }) {
  const t = useTheme();
  const img = thumbOf(r.link);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={r.title}
      onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: r.id } })}
      style={({ pressed }) => [s.card, { backgroundColor: tintFor(r.category || r.cuisine || r.title, t), opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] }]}>
      {img ? (
        <Image source={{ uri: img }} style={s.thumb} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
      ) : (
        <View style={[s.thumb, { height: 110, alignItems: 'center', justifyContent: 'center' }]}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: t.glass, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: serif, fontSize: 38, color: t.ink }}>{(r.title[0] || '?').toUpperCase()}</Text>
          </View>
        </View>
      )}
      <View style={{ padding: space.m, gap: space.s }}>
        <Text numberOfLines={2} style={{ color: t.ink, fontSize: 17, fontWeight: '600' }}>{r.title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {[r.category, r.cuisine, r.style].filter(Boolean).map((x) => <Pill key={x} text={x} />)}
          {hint ? <Pill tone="ok" text={hint} /> : null}
          {r.time ? <Pill tone="ok" text={`${r.time} min`} /> : null}
          {r.link ? <Pill tone="ok" text={sourceOf(r.link)} /> : null}
        </View>
      </View>
      {r.fav ? <View style={{ position: 'absolute', top: 10, right: 10, backgroundColor: t.card, borderRadius: 16, padding: 6 }}><Ionicons name="star" size={18} color={t.accent} /></View> : null}
    </Pressable>
  );
}

const COMMON = ['Chicken', 'Paneer', 'Potato', 'Egg', 'Tomato', 'Onion', 'Rice', 'Mushroom', 'Cauliflower', 'Spinach', 'Fish', 'Dal'];

/** Pick 2-3 ingredients; recipes using all of them come first. */
function PantrySheet({ visible, onClose, value, onChange, suggestions, allUsed, found }: {
  visible: boolean; onClose: () => void; value: string[]; onChange: (v: string[]) => void; suggestions: string[]; allUsed: number; found: number;
}) {
  const t = useTheme();
  const [text, setText] = useState('');
  const has = (x: string) => value.some((v) => v.toLowerCase() === x.toLowerCase());
  const add = (raw: string) => {
    const x = raw.trim().slice(0, 30);
    if (!x || has(x) || value.length >= MAX_PANTRY) return;
    onChange([...value, x]);
    setText('');
  };
  const ideas = [...new Set([...COMMON, ...suggestions])].filter((x) => !has(x)).slice(0, 16);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(30,20,50,0.45)', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: t.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.l, maxHeight: '88%', width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 22, fontWeight: '700' }}>What can I cook?</Text>
            <Btn kind="plain" label="Clear" onPress={() => onChange([])} disabled={!value.length} />
          </View>
          <Text style={{ color: t.mute }}>Pick up to {MAX_PANTRY} ingredients you have. Recipes that use all of them come first, then ones that use some.</Text>
          <ScrollView style={{ marginTop: space.s }} keyboardShouldPersistTaps="handled">
            <Label>Your ingredients</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
              {value.length === 0 ? <Text style={{ color: t.mute }}>None yet. Type below or tap a suggestion.</Text> : null}
              {value.map((v) => <Chip key={v} on label={`${v}  ✕`} onPress={() => onChange(value.filter((x) => x !== v))} />)}
            </View>
            {value.length < MAX_PANTRY ? (
              <View style={{ flexDirection: 'row', gap: space.s, marginTop: space.m, alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Input value={text} onChangeText={setText} placeholder="Type an ingredient, e.g. paneer" autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={() => add(text)} />
                </View>
                <Btn label="Add" kind="outline" onPress={() => add(text)} disabled={!text.trim()} />
              </View>
            ) : <Text style={{ color: t.mute, marginTop: space.m }}>That is {MAX_PANTRY}. Remove one to swap it.</Text>}
            {value.length < MAX_PANTRY ? (
              <>
                <Label>Suggestions</Label>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
                  {ideas.map((x) => <Chip key={x} label={x} onPress={() => add(x)} />)}
                </View>
              </>
            ) : null}
          </ScrollView>
          <Btn
            label={!value.length ? 'Show all recipes' : value.length > 1 ? `Show ${found} recipe${found === 1 ? '' : 's'} (${allUsed} use all)` : `Show ${found} recipe${found === 1 ? '' : 's'}`}
            onPress={onClose}
            style={{ marginTop: space.l }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  avatarRing: { width: 72, height: 72, borderRadius: 36, borderWidth: 3, padding: 3, backgroundColor: '#FFFFFF' },
  avatar: { width: '100%', height: '100%', borderRadius: 33 },
  search: { flexDirection: 'row', alignItems: 'center', gap: space.s, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: space.l, marginTop: space.m },
  card: { flex: 1, borderRadius: radius.xl, overflow: 'hidden' },
  thumb: { height: 150, width: '100%' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  fab: { position: 'absolute', right: space.l, bottom: space.l, width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
});
