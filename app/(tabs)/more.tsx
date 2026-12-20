import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner, Btn, Chip, H, Input } from '../../src/components/ui';
import { Image } from 'expo-image';
import { pickPhoto } from '../../src/lib/photo';
import { checkForUpdate } from '../../src/lib/update';
import { useStore } from '../../src/store';
import { serif, setThemePref, space, useTheme, useThemePref } from '../../src/theme';

export default function More() {
  const t = useTheme();
  const themePref = useThemePref();
  const { recipes, api, setApi, exportJson, importJson, profile, setProfile } = useStore();
  const [url, setUrl] = useState(api);
  const [paste, setPaste] = useState('');
  const [msg, setMsg] = useState('');

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: space.l, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <View style={{ marginHorizontal: -space.l, marginBottom: space.s }}>
          <Banner tint={t.mint}>
            <Text accessibilityRole="header" style={{ fontFamily: serif, fontSize: 32, fontWeight: '700', color: t.ink }}>More</Text>
            <Text style={{ color: t.ink, marginTop: space.xs }}>{recipes.length} recipes saved on this device. Nothing is uploaded anywhere.</Text>
          </Banner>
        </View>

        <H>Profile</H>
        <Text style={{ color: t.mute, marginBottom: space.m }}>Your name and photo show on the home screen. They stay on this device only.</Text>
        <Input value={profile.name} onChangeText={(v) => setProfile({ name: v })} placeholder="Your first name" maxLength={40} autoCapitalize="words" />
        <View style={{ flexDirection: 'row', gap: space.s, marginTop: space.s, flexWrap: 'wrap', alignItems: 'center' }}>
          {profile.photo ? <Image source={{ uri: profile.photo }} style={{ width: 48, height: 48, borderRadius: 24 }} accessibilityIgnoresInvertColors /> : null}
          <Btn kind="outline" icon="image-outline" label={profile.photo ? 'Change photo' : 'Choose photo'} onPress={async () => { const p = await pickPhoto(); if (p) setProfile({ photo: p }); }} />
          {profile.photo ? <Btn kind="plain" label="Remove photo" onPress={() => setProfile({ photo: '' })} /> : null}
        </View>

        <H>Appearance</H>
        <Text style={{ color: t.mute, marginBottom: space.m }}>Bright pastel is the default. “Match phone” follows your phone’s dark mode.</Text>
        <View style={{ flexDirection: 'row', gap: space.s, flexWrap: 'wrap' }}>
          <Chip label="Bright" on={themePref === 'light'} onPress={() => setThemePref('light')} />
          <Chip label="Dark" on={themePref === 'dark'} onPress={() => setThemePref('dark')} />
          <Chip label="Match phone" on={themePref === 'auto'} onPress={() => setThemePref('auto')} />
        </View>

        <H>Backup</H>
        <Text style={{ color: t.mute, marginBottom: space.m }}>Copy a backup and keep it in a note or email to yourself. Paste it here to restore on any device.</Text>
        <View style={{ flexDirection: 'row', gap: space.s, flexWrap: 'wrap' }}>
          <Btn kind="outline" icon="copy-outline" label="Copy backup" onPress={async () => { await Clipboard.setStringAsync(exportJson()); setMsg('Backup copied to clipboard.'); }} />
        </View>
        {Platform.OS === 'web' ? (
          <Btn kind="outline" icon="document-outline" label="Import recipes from a file" style={{ marginTop: space.m }} onPress={() => {
            const el = document.createElement('input');
            el.type = 'file';
            el.accept = '.json,application/json';
            el.onchange = async () => {
              const f = el.files?.[0];
              if (!f) return;
              if (f.size > 8 * 1024 * 1024) { setMsg('That file is too big to be a recipe backup.'); return; }
              try { const n = importJson(await f.text()); setMsg(n ? `Added ${n} recipe${n === 1 ? '' : 's'} from the file.` : 'Nothing new to add: these recipes are already here.'); } catch { setMsg('That doesn’t look like a Food Corner recipe file.'); }
            };
            el.click();
          }} />
        ) : null}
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

        {Platform.OS === 'web' ? (
          <>
            <H>App version</H>
            <Text style={{ color: t.mute }}>New versions download in the background. You can also check yourself.</Text>
            <Btn kind="outline" icon="refresh-outline" label="Check for updates" style={{ marginTop: space.s }} onPress={async () => {
              setMsg('Checking…');
              const r = await checkForUpdate();
              if (r === 'ready') { setMsg('A new version is ready. Tap Update at the top.'); }
              else setMsg(r === 'latest' ? 'You have the latest version.' : 'Updates are not available in this browser. Reload the page instead.');
            }} />
          </>
        ) : null}
        {msg ? <Text accessibilityLiveRegion="polite" style={{ color: t.ok, marginTop: space.l, fontWeight: '600' }}>{msg}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
