import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn, H, Input } from '../../src/components/ui';
import { useStore } from '../../src/store';
import { serif, space, useTheme } from '../../src/theme';

export default function More() {
  const t = useTheme();
  const { recipes, api, setApi, exportJson, importJson } = useStore();
  const [url, setUrl] = useState(api);
  const [paste, setPaste] = useState('');
  const [msg, setMsg] = useState('');

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: space.l, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={{ fontFamily: serif, fontSize: 32, fontWeight: '700', color: t.ink }}>More</Text>
        <Text style={{ color: t.mute, marginTop: space.s }}>{recipes.length} recipes saved on this device. Nothing is uploaded anywhere.</Text>

        <H>Backup</H>
        <Text style={{ color: t.mute, marginBottom: space.m }}>Copy a backup and keep it in a note or email to yourself. Paste it here to restore on any device.</Text>
        <View style={{ flexDirection: 'row', gap: space.s, flexWrap: 'wrap' }}>
          <Btn kind="outline" icon="copy-outline" label="Copy backup" onPress={async () => { await Clipboard.setStringAsync(exportJson()); setMsg('Backup copied to clipboard.'); }} />
        </View>
        <Input multiline value={paste} onChangeText={setPaste} placeholder="Paste a backup here to restore" autoCapitalize="none" autoCorrect={false} style={{ marginTop: space.m, minHeight: 90 }} />
        <Btn kind="outline" label="Restore from pasted backup" style={{ marginTop: space.s }} onPress={() => {
          try { const n = importJson(paste); setMsg(`Restored ${n} new recipe${n === 1 ? '' : 's'}.`); setPaste(''); } catch { setMsg('That doesn’t look like a Food Corner backup.'); }
        }} />

        <H>YouTube transcript service</H>
        <Text style={{ color: t.mute, marginBottom: space.m }}>
          Optional. Paste the address of your own Food Corner transcript worker (see README) to fetch YouTube transcripts with one tap. Only the public video id is sent to it.
        </Text>
        <Input value={url} onChangeText={setUrl} placeholder="https://food-corner-transcript.yourname.workers.dev" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
        <Btn label="Save address" style={{ marginTop: space.s }} onPress={() => setMsg(setApi(url) ? 'Saved.' : 'The address must start with https://')} />

        {msg ? <Text accessibilityLiveRegion="polite" style={{ color: t.ok, marginTop: space.l, fontWeight: '600' }}>{msg}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
