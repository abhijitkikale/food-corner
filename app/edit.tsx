import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { IngredientEditor } from '../src/components/IngredientEditor';
import { Btn, Check, Chip, Input, Label } from '../src/components/ui';
import { Candidate, fromDescription, fromTranscript, methodFromDescription, toSteps } from '../src/lib/extract';
import { parseLine } from '../src/lib/ingredients';
import { DIETS, PRESETS } from '../src/lib/presets';
import { fetchTranscript, isHttpUrl, sourceOf, validApi, ytId } from '../src/lib/youtube';
import { blankRecipe, useStore } from '../src/store';
import { radius, space, useTheme } from '../src/theme';
import { Recipe } from '../src/types';

type Item = { t: string; s: string; on: boolean };
type Panel = { msg?: string; items?: Item[]; method?: string; addMethod?: boolean };

function Suggest({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: string[] }) {
  const filtered = value ? options.filter((o) => o.toLowerCase().includes(value.toLowerCase()) && o !== value) : options;
  return (
    <>
      <Label>{label}</Label>
      <Input value={value} onChangeText={set} placeholder="Type or pick below" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s, paddingVertical: space.s }} keyboardShouldPersistTaps="handled">
        {filtered.slice(0, 14).map((o) => <Chip key={o} label={o} onPress={() => set(o)} />)}
      </ScrollView>
    </>
  );
}

export default function Edit() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { recipes, save, api } = useStore();
  const [r, setR] = useState<Recipe>(() => recipes.find((x) => x.id === id) ?? blankRecipe());
  const [panel, setPanel] = useState<Panel | null>(null);
  const [busy, setBusy] = useState(false);
  const up = <K extends keyof Recipe>(k: K, v: Recipe[K]) => setR((c) => ({ ...c, [k]: v }));
  const csv = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

  /** Ingredients + method suggestions from a description and/or transcript. */
  const showCandidates = (desc: string, transcript: string) => {
    const dIng = fromDescription(desc);
    const tr: Candidate[] = fromTranscript(transcript);
    const have = new Set(r.items.map((x) => [x.q, x.u, x.n].filter(Boolean).join(' ').toLowerCase()));
    const items: Item[] = [
      ...dIng.map((x) => ({ t: x, s: 'from description', on: !/[-:–]\s*$/.test(x) })),
      ...(dIng.length >= 3 ? [] : tr).map((x) => ({ t: x.text, s: x.qty ? 'spoken' : 'mentioned', on: x.qty })),
    ].filter((x) => !have.has(x.t.toLowerCase()));
    const method = methodFromDescription(desc) || toSteps(transcript).split('\n').slice(0, 60).join('\n');
    if (!items.length && !method) return setPanel({ msg: 'Nothing found. Try pasting the full transcript or the video description.' });
    setPanel({ items, method, addMethod: !r.steps.trim() && !!method });
  };

  const getTranscript = async () => {
    const link = r.link.trim();
    const manual = ' Or open the video on YouTube → more → Show transcript, copy it, and paste it into the box below.';
    if (!link) return setPanel({ msg: 'Paste a recipe link first.' });
    const vid = ytId(link);
    if (!vid) return setPanel({ msg: 'Transcripts work for YouTube links. For Facebook, Instagram or websites, paste the caption or recipe text into the box below, then tap “Find ingredients & method”.' });
    if (!api || !validApi(api)) return setPanel({ msg: 'Transcript service not set up yet. Add its address under More (see README).' + manual });
    setBusy(true); setPanel({ msg: 'Fetching transcript…' });
    try {
      const j = await fetchTranscript(api, vid);
      setR((c) => ({ ...c, title: c.title || j.title, transcript: j.transcript || j.description }));
      if (!j.transcript && !j.description) return setPanel({ msg: 'This video has no captions.' + manual });
      showCandidates(j.description, j.transcript);
    } catch {
      setPanel({ msg: 'Couldn’t fetch the transcript. The service may be offline or YouTube blocked it.' + manual });
    } finally { setBusy(false); }
  };

  const addPicked = () => {
    const pick = (panel?.items ?? []).filter((x) => x.on).map((x) => parseLine(x.t));
    setR((c) => ({
      ...c,
      items: [...c.items, ...pick],
      steps: panel?.addMethod && panel.method ? [c.steps.trim(), panel.method].filter(Boolean).join('\n\n') : c.steps,
    }));
    setPanel(null);
  };

  const onSave = () => {
    const link = r.link.trim();
    if (!r.title.trim() && !link) return setPanel({ msg: 'Add a name or a link first.' });
    if (link && !isHttpUrl(link)) return setPanel({ msg: 'The link must start with http:// or https://' });
    save({ ...r, link, items: r.items.filter((i) => i.n.trim() || i.q.trim()), title: r.title.trim() || `${sourceOf(link)} recipe` });
    if (router.canGoBack()) router.back(); else router.replace('/');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: space.l, paddingBottom: 120, maxWidth: 800, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Label>Recipe link (YouTube, Facebook, Instagram, website)</Label>
        <Input value={r.link} onChangeText={(v) => up('link', v)} placeholder="https://" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        <Btn kind="outline" icon="sparkles-outline" label={busy ? 'Working…' : 'Get transcript & ingredients'} disabled={busy} onPress={getTranscript} style={{ marginTop: space.m }} />

        <Label>Transcript or video description (paste here if it doesn’t load)</Label>
        <Input multiline value={r.transcript} onChangeText={(v) => up('transcript', v)} placeholder="Paste a transcript or caption here" style={{ minHeight: 90 }} />
        <View style={{ flexDirection: 'row', gap: space.s, marginTop: space.s, flexWrap: 'wrap' }}>
          <Btn kind="outline" label="Find ingredients & method" onPress={() => r.transcript.trim() ? showCandidates(r.transcript, r.transcript) : setPanel({ msg: 'Paste a transcript first.' })} />
        </View>

        {panel && (
          <View accessibilityLiveRegion="polite" style={{ marginTop: space.m, padding: space.m, borderRadius: radius.l, backgroundColor: t.mint }}>
            {panel.msg ? <Text style={{ color: t.ink }}>{panel.msg}</Text> : null}
            {panel.items && panel.items.length > 0 ? (
              <>
                <Text style={{ color: t.ink, fontWeight: '700' }}>Found {panel.items.length} possible ingredients</Text>
                <Text style={{ color: t.ink, fontSize: 13 }}>Untick anything wrong. You can edit quantities and units afterwards.</Text>
                {panel.items.map((x, i) => (
                  <Check key={i} plain label={x.t} sub={x.s} on={x.on} onPress={() => setPanel((p) => p && { ...p, items: p.items!.map((y, k) => (k === i ? { ...y, on: !y.on } : y)) })} />
                ))}
              </>
            ) : null}
            {panel.method ? (
              <>
                <Text style={{ color: t.ink, fontWeight: '700', marginTop: space.m }}>Method from the video</Text>
                <Text numberOfLines={4} style={{ color: t.ink, fontSize: 13 }}>{panel.method}</Text>
                <Check plain label="Add this as the method" sub={r.steps.trim() ? 'It will be added below your current method' : undefined} on={!!panel.addMethod} onPress={() => setPanel((p) => p && { ...p, addMethod: !p.addMethod })} />
              </>
            ) : null}
            {panel.items || panel.method ? <Btn label="Add selected to my recipe" onPress={addPicked} style={{ marginTop: space.m }} /> : null}
          </View>
        )}

        <Label>Recipe name</Label>
        <Input value={r.title} onChangeText={(v) => up('title', v)} placeholder="e.g. Butter chicken" />
        <Suggest label="Category" value={r.category} set={(v) => up('category', v)} options={PRESETS.category} />
        <Suggest label="Cuisine / region" value={r.cuisine} set={(v) => up('cuisine', v)} options={PRESETS.cuisine} />
        <Suggest label="Cooking style" value={r.style} set={(v) => up('style', v)} options={PRESETS.style} />
        <Suggest label="Main ingredient" value={r.main} set={(v) => up('main', v)} options={PRESETS.main} />

        <Label>Diet and extras</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s }}>
          {DIETS.map((d) => <Chip key={d} label={d} on={r.diet.includes(d)} onPress={() => up('diet', r.diet.includes(d) ? r.diet.filter((x) => x !== d) : [...r.diet, d])} />)}
        </View>

        <View style={{ flexDirection: 'row', gap: space.m }}>
          <View style={{ flex: 1 }}><Label>Time (min)</Label><Input value={r.time ? String(r.time) : ''} onChangeText={(v) => up('time', Number(v.replace(/\D/g, '')) || 0)} keyboardType="number-pad" /></View>
          <View style={{ flex: 1 }}>
            <Label>Difficulty</Label>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', minHeight: 48, alignItems: 'center' }}>
              {(['Easy', 'Medium', 'Hard'] as const).map((d) => <Chip key={d} label={d} on={r.difficulty === d} onPress={() => up('difficulty', r.difficulty === d ? '' : d)} />)}
            </View>
          </View>
        </View>

        <Label>The ingredients below are for how many people?</Label>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.m }}>
          <Btn kind="outline" label="−" onPress={() => up('servings', Math.max(0, r.servings - 1))} style={{ minWidth: 52 }} />
          <Input value={r.servings ? String(r.servings) : ''} onChangeText={(v) => up('servings', Number(v.replace(/\D/g, '')) || 0)} keyboardType="number-pad" placeholder="e.g. 4" style={{ width: 90, textAlign: 'center' }} />
          <Btn kind="outline" label="+" onPress={() => up('servings', Math.min(999, r.servings + 1))} style={{ minWidth: 52 }} />
          <Text style={{ color: t.mute }}>people</Text>
        </View>
        <Text style={{ color: t.mute, fontSize: 13, marginTop: space.xs }}>Later you can change the number when cooking, sharing or making a shopping list, and every quantity adjusts.</Text>

        <Label>Ingredients</Label>
        <IngredientEditor items={r.items} onChange={(v) => up('items', v)} />

        <Label>Equipment needed (one per line)</Label>
        <Input multiline value={r.equipment} onChangeText={(v) => up('equipment', v)} placeholder={'Oven\nMixing bowl'} style={{ minHeight: 80 }} />
        <Label>Method</Label>
        <Input multiline value={r.steps} onChangeText={(v) => up('steps', v)} placeholder="Type the steps, or use “Find ingredients & method” above" style={{ minHeight: 140 }} />
        <View style={{ flexDirection: 'row', gap: space.s, marginTop: space.s, flexWrap: 'wrap' }}>
          <Btn kind="outline" label="Use transcript as method draft" onPress={() => r.transcript.trim() ? up('steps', [r.steps.trim(), toSteps(r.transcript)].filter(Boolean).join('\n\n')) : setPanel({ msg: 'Paste a transcript at the top first.' })} />
        </View>

        <Label>My notes</Label>
        <Input multiline value={r.notes} onChangeText={(v) => up('notes', v)} style={{ minHeight: 70 }} />
        <Label>Tags (comma separated)</Label>
        <Input value={r.tags.join(', ')} onChangeText={(v) => up('tags', csv(v))} placeholder="party, kids, festival" autoCapitalize="none" />
        <Label>Saved from (who sent it, or where you saw it)</Label>
        <Input value={r.from} onChangeText={(v) => up('from', v)} />

        <View style={{ flexDirection: 'row', gap: space.m, marginTop: space.xl }}>
          <Btn kind="outline" label="Cancel" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ flex: 1 }} />
          <Btn label="Save recipe" onPress={onSave} style={{ flex: 2 }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
