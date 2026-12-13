import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Btn, Check, Chip, Input, Label } from '../src/components/ui';
import { Candidate, fromDescription, fromTranscript, lines, toSteps } from '../src/lib/extract';
import { DIETS, PRESETS } from '../src/lib/presets';
import { fetchTranscript, isHttpUrl, sourceOf, validApi, ytId } from '../src/lib/youtube';
import { blankRecipe, useStore } from '../src/store';
import { radius, space, useTheme } from '../src/theme';
import { Recipe } from '../src/types';

type Item = { t: string; s: string; on: boolean };

function Suggest({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: string[] }) {
  const t = useTheme();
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
  const [panel, setPanel] = useState<{ msg?: string; items?: Item[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const up = <K extends keyof Recipe>(k: K, v: Recipe[K]) => setR((c) => ({ ...c, [k]: v }));
  const csv = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

  const showCandidates = (desc: string[], tr: Candidate[]) => {
    const have = new Set(lines(r.ingredients).map((x) => x.toLowerCase()));
    const items: Item[] = [
      ...desc.map((x) => ({ t: x, s: 'from description', on: !/[-:–]\s*$/.test(x) })),
      ...(desc.length >= 3 ? [] : tr).map((x) => ({ t: x.text, s: x.qty ? 'spoken' : 'mentioned', on: x.qty })),
    ].filter((x) => !have.has(x.t.toLowerCase()));
    setPanel(items.length ? { items } : { msg: 'No new ingredients found. Try pasting the video description or the full transcript below.' });
  };

  const getTranscript = async () => {
    const link = r.link.trim();
    const manual = ' Or open the video on YouTube → more → Show transcript, copy it and paste it into the transcript box below.';
    if (!link) return setPanel({ msg: 'Paste a recipe link first.' });
    const vid = ytId(link);
    if (!vid) return setPanel({ msg: 'Transcripts work for YouTube links. For Facebook, Instagram or websites, paste the caption or recipe text into the box below, then tap “Find ingredients”.' });
    if (!api || !validApi(api)) return setPanel({ msg: 'Transcript service not set up yet. Add its address under More (see README).' + manual });
    setBusy(true); setPanel({ msg: 'Fetching transcript…' });
    try {
      const j = await fetchTranscript(api, vid);
      setR((c) => ({ ...c, title: c.title || j.title, transcript: j.transcript || j.description }));
      if (!j.transcript && !j.description) return setPanel({ msg: 'This video has no captions.' + manual });
      showCandidates(fromDescription(j.description), fromTranscript(j.transcript));
    } catch {
      setPanel({ msg: 'Couldn’t fetch the transcript. The service may be offline or YouTube blocked it.' + manual });
    } finally { setBusy(false); }
  };

  const addPicked = () => {
    const pick = (panel?.items ?? []).filter((x) => x.on).map((x) => x.t);
    up('ingredients', [r.ingredients.trim(), ...pick].filter(Boolean).join('\n'));
    setPanel(null);
  };

  const onSave = () => {
    const link = r.link.trim();
    if (!r.title.trim() && !link) return setPanel({ msg: 'Add a name or a link first.' });
    if (link && !isHttpUrl(link)) return setPanel({ msg: 'The link must start with http:// or https://' });
    save({ ...r, link, title: r.title.trim() || `${sourceOf(link)} recipe` });
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: space.l, paddingBottom: 120, maxWidth: 800, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Label>Recipe link (YouTube, Facebook, Instagram, website)</Label>
        <Input value={r.link} onChangeText={(v) => up('link', v)} placeholder="https://" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        <Btn kind="outline" icon="sparkles-outline" label={busy ? 'Working…' : 'Get transcript & ingredients'} disabled={busy} onPress={getTranscript} style={{ marginTop: space.m }} />

        {panel && (
          <View accessibilityLiveRegion="polite" style={{ marginTop: space.m, padding: space.m, borderRadius: radius.m, borderWidth: 1, borderColor: 'transparent', backgroundColor: t.mint }}>
            {panel.msg ? <Text style={{ color: t.ink }}>{panel.msg}</Text> : null}
            {panel.items ? (
              <>
                <Text style={{ color: t.ink, fontWeight: '700' }}>Found {panel.items.length} possible ingredients</Text>
                <Text style={{ color: t.mute, fontSize: 13 }}>Untick anything wrong. You can edit the list afterwards.</Text>
                {panel.items.map((x, i) => (
                  <Check key={i} plain label={x.t} sub={x.s} on={x.on} onPress={() => setPanel((p) => p && { ...p, items: p.items!.map((y, k) => (k === i ? { ...y, on: !y.on } : y)) })} />
                ))}
                <Btn label="Add selected to ingredients" onPress={addPicked} style={{ marginTop: space.m }} />
              </>
            ) : null}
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
          <View style={{ flex: 1 }}><Label>Serves</Label><Input value={r.servings ? String(r.servings) : ''} onChangeText={(v) => up('servings', Number(v.replace(/\D/g, '')) || 0)} keyboardType="number-pad" /></View>
        </View>
        <Label>Difficulty</Label>
        <View style={{ flexDirection: 'row', gap: space.s }}>
          {(['Easy', 'Medium', 'Hard'] as const).map((d) => <Chip key={d} label={d} on={r.difficulty === d} onPress={() => up('difficulty', r.difficulty === d ? '' : d)} />)}
        </View>

        <Label>Ingredients (one per line)</Label>
        <Input multiline value={r.ingredients} onChangeText={(v) => up('ingredients', v)} placeholder={'2 cups flour\n1 tsp salt'} />
        <Label>Equipment needed (one per line)</Label>
        <Input multiline value={r.equipment} onChangeText={(v) => up('equipment', v)} placeholder={'Oven\nMixing bowl'} style={{ minHeight: 80 }} />
        <Label>Method</Label>
        <Input multiline value={r.steps} onChangeText={(v) => up('steps', v)} />

        <Label>Transcript or video description (paste here if it doesn’t load)</Label>
        <Input multiline value={r.transcript} onChangeText={(v) => up('transcript', v)} placeholder="Paste a transcript or caption, then tap Find ingredients" />
        <View style={{ flexDirection: 'row', gap: space.s, marginTop: space.s, flexWrap: 'wrap' }}>
          <Btn kind="outline" label="Find ingredients" onPress={() => r.transcript.trim() ? showCandidates(fromDescription(r.transcript), fromTranscript(r.transcript)) : setPanel({ msg: 'Paste a transcript first.' })} />
          <Btn kind="outline" label="Use as method draft" onPress={() => r.transcript.trim() && up('steps', [r.steps.trim(), toSteps(r.transcript)].filter(Boolean).join('\n\n'))} />
        </View>

        <Label>My notes</Label>
        <Input multiline value={r.notes} onChangeText={(v) => up('notes', v)} style={{ minHeight: 70 }} />
        <Label>Tags (comma separated)</Label>
        <Input value={r.tags.join(', ')} onChangeText={(v) => up('tags', csv(v))} placeholder="party, kids, festival" autoCapitalize="none" />
        <Label>Saved from (who sent it, or where you saw it)</Label>
        <Input value={r.from} onChangeText={(v) => up('from', v)} />

        <View style={{ flexDirection: 'row', gap: space.m, marginTop: space.xl }}>
          <Btn kind="outline" label="Cancel" onPress={() => router.back()} style={{ flex: 1 }} />
          <Btn label="Save recipe" onPress={onSave} style={{ flex: 2 }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
