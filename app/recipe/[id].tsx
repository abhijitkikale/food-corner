import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Platform, ScrollView, Share, Text, View, Pressable } from 'react-native';
import { Btn, Check, H, Panel, Pill } from '../../src/components/ui';
import { lines } from '../../src/lib/extract';
import { isHttpUrl, sourceOf, thumbOf } from '../../src/lib/youtube';
import { useStore } from '../../src/store';
import { radius, serif, space, tintFor, useTheme } from '../../src/theme';

export default function Detail() {
  useKeepAwake(); // screen stays on while cooking
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { recipes, patch, remove, addShop } = useStore();
  const r = recipes.find((x) => x.id === id);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [showT, setShowT] = useState(false);
  const [added, setAdded] = useState(false);
  if (!r) return <View style={{ padding: space.xl }}><Text style={{ color: t.mute }}>This recipe was deleted.</Text></View>;

  const ing = lines(r.ingredients), eq = lines(r.equipment);
  const img = thumbOf(r.link);
  const buzz = () => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
  const tick = (k: string) => setTicked((c) => ({ ...c, [k]: !c[k] }));
  const share = () => Share.share({ message: `${r.title}\n${r.link}\n\n${r.ingredients ? 'Ingredients:\n' + r.ingredients + '\n\n' : ''}${r.steps}` }).catch(() => {});

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <Btn kind="plain" label="Edit" onPress={() => router.push({ pathname: '/edit', params: { id: r.id } })} /> }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 80 }}>
        {img ? <Image source={{ uri: img }} style={{ height: 220, width: '100%', borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl }} contentFit="cover" accessibilityIgnoresInvertColors /> : null}
        <View style={{ padding: space.l, maxWidth: 800, width: '100%', alignSelf: 'center' }}>
          <Text accessibilityRole="header" style={{ fontFamily: serif, fontSize: 30, lineHeight: 36, fontWeight: '700', color: t.ink }}>{r.title}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.m }}>
            {[r.category, r.cuisine, r.style, r.main].filter(Boolean).map((x) => <Pill key={x} text={x} />)}
            {r.diet.map((x) => <Pill key={x} tone="ok" text={x} />)}
            {r.tags.map((x) => <Pill key={x} text={`#${x}`} />)}
          </View>
          <Text style={{ color: t.mute, marginTop: space.m }}>
            {[r.time ? `${r.time} min` : '', r.servings ? `Serves ${r.servings}` : '', r.difficulty, r.from ? `From ${r.from}` : '', r.cooked ? `Cooked ${r.cooked}×` : ''].filter(Boolean).join('  ·  ')}
          </Text>

          <View style={{ flexDirection: 'row', marginTop: space.s }} accessibilityLabel={`Rating ${r.rating} of 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} star`} onPress={() => { buzz(); patch(r.id, { rating: r.rating === n ? 0 : n }); }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 28, color: r.rating >= n ? t.accent : t.mute }}>★</Text>
              </Pressable>
            ))}
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginTop: space.s }}>
            {r.link && isHttpUrl(r.link) ? <Btn icon="play" label={`Open ${sourceOf(r.link)}`} onPress={() => Linking.openURL(r.link)} /> : null}
            <Btn kind="outline" icon={r.fav ? 'star' : 'star-outline'} label={r.fav ? 'Favourite' : 'Favourite'} onPress={() => { buzz(); patch(r.id, { fav: !r.fav }); }} />
            <Btn kind="outline" icon="checkmark-circle-outline" label="I cooked this" onPress={() => { buzz(); patch(r.id, { cooked: r.cooked + 1 }); }} />
            <Btn kind="outline" icon="share-outline" label="Share" onPress={share} />
          </View>

          {eq.length > 0 && (<><H>Equipment</H><Panel tint={t.butter}>{eq.map((x, i) => <Check key={'e' + i} label={x} on={!!ticked['e' + i]} onPress={() => tick('e' + i)} />)}</Panel></>)}
          {ing.length > 0 && (
            <>
              <H>Ingredients</H>
              <Panel tint={t.mint}>{ing.map((x, i) => <Check key={'i' + i} label={x} on={!!ticked['i' + i]} onPress={() => tick('i' + i)} />)}</Panel>
              <Btn kind="outline" icon="cart-outline" label={added ? 'Added to shopping list' : 'Add to shopping list'} style={{ marginTop: space.m, alignSelf: 'flex-start' }} onPress={() => { addShop(ing, r.title); setAdded(true); }} />
            </>
          )}
          {r.steps ? (<><H>Method</H><Panel tint={t.lilac} style={{ paddingVertical: space.m }}><Text style={{ color: t.ink, fontSize: 16, lineHeight: 24 }}>{r.steps}</Text></Panel></>) : null}
          {r.notes ? (<><H>My notes</H><Panel tint={t.peach} style={{ paddingVertical: space.m }}><Text style={{ color: t.ink, fontSize: 16, lineHeight: 24 }}>{r.notes}</Text></Panel></>) : null}
          {r.transcript ? (
            <>
              <Btn kind="plain" label={showT ? 'Hide transcript' : 'Show saved transcript'} onPress={() => setShowT(!showT)} style={{ alignSelf: 'flex-start', marginTop: space.l }} />
              {showT ? <Text selectable style={{ color: t.mute, lineHeight: 22 }}>{r.transcript}</Text> : null}
            </>
          ) : null}
          {!ing.length && !r.steps ? <Text style={{ color: t.mute, marginTop: space.l }}>Tip: tap Edit and use “Get transcript & ingredients” so you don’t need to re-watch the video.</Text> : null}

          <Btn kind="plain" icon="trash-outline" label="Delete recipe" style={{ marginTop: space.xl, alignSelf: 'flex-start' }} onPress={() => { remove(r.id); router.back(); }} />
        </View>
      </ScrollView>
    </>
  );
}
