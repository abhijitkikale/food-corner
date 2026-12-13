import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Btn, Chip, Pill } from '../../src/components/ui';
import { pickPhoto } from '../../src/lib/photo';
import { sourceOf, thumbOf } from '../../src/lib/youtube';
import { useStore } from '../../src/store';
import { radius, serif, space, tintFor, useTheme } from '../../src/theme';
import { Recipe } from '../../src/types';

type Dim = 'category' | 'cuisine' | 'style';

export default function Recipes() {
  const t = useTheme();
  const { recipes, ready, profile, setProfile } = useStore();
  const { width } = useWindowDimensions();
  const cols = width > 1000 ? 3 : width > 640 ? 2 : 1;
  const [q, setQ] = useState('');
  const [fav, setFav] = useState(false);
  const [f, setF] = useState<Partial<Record<Dim, string>>>({});

  const used = (d: Dim) => [...new Set(recipes.map((r) => r[d]).filter(Boolean))].sort();
  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return recipes
      .filter((r) => (!fav || r.fav) && (['category', 'cuisine', 'style'] as Dim[]).every((d) => !f[d] || r[d] === f[d]))
      .filter((r) => {
        if (!words.length) return true;
        const hay = [r.title, r.category, r.cuisine, r.style, r.main, r.ingredients, r.notes, r.from, r.tags.join(' '), r.diet.join(' ')].join(' ').toLowerCase();
        return words.every((w) => hay.includes(w));
      })
      .sort((a, b) => b.added - a.added);
  }, [recipes, q, fav, f]);

  const toggle = (d: Dim, v: string) => setF((c) => ({ ...c, [d]: c[d] === v ? undefined : v }));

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
          <Chip label="Favourites" on={fav} onPress={() => setFav(!fav)} />
          {(['category', 'cuisine', 'style'] as Dim[]).flatMap((d) => used(d).map((v) => <Chip key={d + v} label={v} on={f[d] === v} onPress={() => toggle(d, v)} />))}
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
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ padding: space.l, paddingBottom: 100, gap: space.m }}
          columnWrapperStyle={cols > 1 ? { gap: space.m } : undefined}
          ListEmptyComponent={<Text style={{ color: t.mute, textAlign: 'center', marginTop: space.xl }}>No recipes match.</Text>}
          renderItem={({ item }) => <Card r={item} />}
        />
      )}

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

function Card({ r }: { r: Recipe }) {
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
          {r.time ? <Pill tone="ok" text={`${r.time} min`} /> : null}
          {r.link ? <Pill tone="ok" text={sourceOf(r.link)} /> : null}
        </View>
      </View>
      {r.fav ? <View style={{ position: 'absolute', top: 10, right: 10, backgroundColor: t.card, borderRadius: 16, padding: 6 }}><Ionicons name="star" size={18} color={t.accent} /></View> : null}
    </Pressable>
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
