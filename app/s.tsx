import { router, Stack } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Banner, Btn, Check, Chip, H, Panel, Pill } from '../src/components/ui';
import { lines } from '../src/lib/extract';
import { Lang, LANGS, nameIn, scaled } from '../src/lib/ingredients';
import { decodeShared } from '../src/lib/share';
import { isHttpUrl } from '../src/lib/youtube';
import { newId, sanitizeRecipe, useStore } from '../src/store';
import { radius, serif, space, useTheme } from '../src/theme';
import { Recipe } from '../src/types';

/** The page a friend sees. The recipe travels inside the link (#fragment): no server ever stores or sees it. */
function parse(): { r: Recipe; by: string } | null {
  if (Platform.OS !== 'web') return null;
  const m = window.location.hash.match(/d=([A-Za-z0-9_-]+)/);
  const raw: any = m ? decodeShared(m[1]) : null;
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return null;
  const r = sanitizeRecipe({
    id: newId(), title: raw.t, items: raw.i, servings: raw.s, category: raw.c, cuisine: raw.cu, style: raw.st, time: raw.tm,
    difficulty: raw.df, diet: raw.d, equipment: raw.e, steps: raw.m, notes: raw.n, link: raw.l,
  });
  if (!r) return null;
  const by = typeof raw.by === 'string' ? raw.by.slice(0, 40) : '';
  return { r, by };
}

export default function Shared() {
  const t = useTheme();
  const { save } = useStore();
  const data = useMemo(() => parse(), []);
  const [lang, setLang] = useState<Lang>('en');
  const [want, setWant] = useState<number | null>(null);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (Platform.OS === 'web' && data) document.title = `${data.r.title} · Food Corner`; }, [data]);

  if (!data) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, backgroundColor: t.bg }}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text style={{ fontFamily: serif, fontSize: 24, color: t.ink, textAlign: 'center' }}>This recipe link looks incomplete</Text>
        <Text style={{ color: t.mute, textAlign: 'center', marginVertical: space.m }}>Ask your friend to share it again. Long links sometimes get cut off by messaging apps.</Text>
        <Btn label="Open Food Corner" onPress={() => router.replace('/')} />
      </View>
    );
  }

  const { r, by } = data;
  const base = r.servings;
  const people = want ?? base;
  const f = base && people ? people / base : 1;
  const eq = lines(r.equipment);
  const hasLang = r.items.some((i) => i.mr || i.hi);
  const step = (d: number) => setWant(Math.max(1, Math.min(999, people + d)));

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={{ paddingBottom: 60 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ maxWidth: 800, width: '100%', alignSelf: 'center' }}>
        <View style={{ paddingTop: space.l }}>
          <Banner tint={t.rose}>
            <Text style={{ color: t.ink, fontSize: 13, fontWeight: '700', letterSpacing: 0.6 }}>{by ? `FROM ${by.toUpperCase()}’S FOOD CORNER` : 'A RECIPE SHARED WITH YOU'}</Text>
            <Text accessibilityRole="header" style={{ fontFamily: serif, fontSize: 32, lineHeight: 38, fontWeight: '700', color: t.ink, marginTop: space.xs }}>{r.title}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.m }}>
              {[r.category, r.cuisine, r.style].filter(Boolean).map((x) => <Pill key={x} text={x} />)}
              {r.time ? <Pill tone="ok" text={`${r.time} min`} /> : null}
              {r.difficulty ? <Pill text={r.difficulty} /> : null}
              {r.diet.map((x) => <Pill key={x} tone="ok" text={x} />)}
            </View>
          </Banner>
        </View>

        <View style={{ padding: space.l }}>
          {r.link && isHttpUrl(r.link) ? <Btn icon="play" label="Watch the video" onPress={() => Linking.openURL(r.link)} style={{ alignSelf: 'flex-start' }} /> : null}

          {eq.length > 0 && (<><H>Equipment</H><Panel tint={t.butter}>{eq.map((x, i) => <Check key={'e' + i} label={x} on={!!ticked['e' + i]} onPress={() => setTicked((c) => ({ ...c, ['e' + i]: !c['e' + i] }))} />)}</Panel></>)}

          {r.items.length > 0 && (
            <>
              <H>Ingredients</H>
              {base ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, flexWrap: 'wrap', marginBottom: space.s }}>
                  <Text style={{ color: t.ink, fontWeight: '600' }}>For</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Fewer people" onPress={() => step(-1)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.chip, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: t.ink, fontSize: 24 }}>−</Text></Pressable>
                  <Text accessibilityLiveRegion="polite" style={{ color: t.ink, fontSize: 20, fontWeight: '700', minWidth: 28, textAlign: 'center' }}>{people}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="More people" onPress={() => step(1)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.chip, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: t.ink, fontSize: 24 }}>+</Text></Pressable>
                  <Text style={{ color: t.ink, fontWeight: '600' }}>people</Text>
                </View>
              ) : null}
              {hasLang ? (
                <View style={{ flexDirection: 'row', gap: space.s, marginBottom: space.s, flexWrap: 'wrap' }}>
                  {LANGS.map((l) => <Chip key={l.id} label={l.label} on={lang === l.id} onPress={() => setLang(l.id)} />)}
                </View>
              ) : null}
              <Panel tint={t.mint}>
                {r.items.map((it, i) => {
                  const s = scaled(it, f);
                  return <Check key={'i' + i} label={[s.q, s.u, nameIn(it, lang, f)].filter(Boolean).join(' ')} on={!!ticked['i' + i]} onPress={() => setTicked((c) => ({ ...c, ['i' + i]: !c['i' + i] }))} />;
                })}
              </Panel>
            </>
          )}
          {r.steps ? (<><H>Method</H><Panel tint={t.lilac} style={{ paddingVertical: space.m }}><Text style={{ color: t.ink, fontSize: 16, lineHeight: 24 }}>{r.steps}</Text></Panel></>) : null}
          {r.notes ? (<><H>Notes</H><Panel tint={t.peach} style={{ paddingVertical: space.m }}><Text style={{ color: t.ink, fontSize: 16, lineHeight: 24 }}>{r.notes}</Text></Panel></>) : null}

          <View style={{ marginTop: space.xl, padding: space.l, borderRadius: radius.l, backgroundColor: t.sky }}>
            <Text style={{ color: t.ink, fontWeight: '700', fontSize: 16 }}>Keep this recipe</Text>
            <Text style={{ color: t.ink, marginVertical: space.s }}>Save a copy in your own Food Corner, with quantities for the number of people you choose. It stays on your device.</Text>
            <Btn icon="bookmark-outline" label={saved ? 'Saved. Open my recipes' : 'Save to my Food Corner'}
              onPress={() => { if (saved) router.replace('/'); else { save({ ...r, servings: people || r.servings, items: r.items.map((i) => ({ ...i, ...scaled(i, f), n: nameIn({ ...i, mr: undefined, hi: undefined }, 'en', f), mr: i.mr ? nameIn({ ...i, hi: undefined, n: i.mr }, 'en', f) : undefined, hi: i.hi ? nameIn({ ...i, mr: undefined, n: i.hi }, 'en', f) : undefined })), from: by ? `${by}’s Food Corner` : 'Shared link', fav: false, rating: 0, cooked: 0 }); setSaved(true); } }} />
          </View>
          <Pressable accessibilityRole="link" onPress={() => router.replace('/')} style={{ marginTop: space.l, minHeight: 44, justifyContent: 'center' }}>
            <Text style={{ color: t.mute, textAlign: 'center' }}>Made with Food Corner</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
