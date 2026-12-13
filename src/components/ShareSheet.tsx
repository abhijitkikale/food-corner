import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Share, Switch, Text, View } from 'react-native';
import { buildShared, shareText, shareUrl, ShareOpts } from '../lib/share';
import { Recipe } from '../types';
import { radius, space, useTheme } from '../theme';
import { Btn } from './ui';

function Row({ label, sub, value, onChange, disabled }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: space.m, opacity: disabled ? 0.45 : 1 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.ink, fontSize: 16, fontWeight: '600' }}>{label}</Text>
        {sub ? <Text style={{ color: t.mute, fontSize: 13 }}>{sub}</Text> : null}
      </View>
      <Switch accessibilityLabel={label} value={value && !disabled} disabled={disabled} onValueChange={onChange} trackColor={{ true: t.accent, false: t.line }} />
    </View>
  );
}

export function ShareSheet({ visible, onClose, recipe, servings, name }: { visible: boolean; onClose: () => void; recipe: Recipe; servings: number; name: string }) {
  const t = useTheme();
  const [o, setO] = useState<Omit<ShareOpts, 'servings'>>({ byName: true, link: false, equipment: true, method: true, notes: false, languages: true });
  const [msg, setMsg] = useState('');
  const opts: ShareOpts = { ...o, servings };
  const hasLink = !!recipe.link;
  const hasLang = recipe.items.some((i) => i.mr || i.hi);
  const set = (k: keyof typeof o) => (v: boolean) => setO((c) => ({ ...c, [k]: v }));

  const url = () => shareUrl(buildShared(recipe, opts, name));
  const sendLink = async () => {
    const u = url();
    try { await Share.share({ message: `${recipe.title}${o.byName && name ? ` — ${name}’s Food Corner` : ''}\n${u}`, url: u }); } catch {}
  };
  const copy = async () => { await Clipboard.setStringAsync(url()); setMsg('Link copied. Paste it in WhatsApp or a message.'); };
  const sendText = async () => { try { await Share.share({ message: shareText(recipe, opts, name) }); } catch {} };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(30,20,50,0.45)', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: t.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.l, maxHeight: '90%', width: '100%', maxWidth: 720, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 22, fontWeight: '700' }}>Share this recipe</Text>
            <Btn kind="plain" label="Close" onPress={onClose} />
          </View>
          <Text style={{ color: t.mute }}>Your friend gets a pretty page with ingredients for {servings || 'the same number of'} people. Choose what goes on it.</Text>
          <ScrollView style={{ marginTop: space.s }}>
            <Row label={name ? `Show “${name}’s Food Corner”` : 'Show my name'} sub={name ? 'Your name appears at the top of the page' : 'Set your name in More → Profile'} value={o.byName} onChange={set('byName')} disabled={!name} />
            <Row label="Include the video / source link" sub={hasLink ? 'YouTube, Facebook or website link' : 'This recipe has no link'} value={o.link} onChange={set('link')} disabled={!hasLink} />
            <Row label="Equipment list" value={o.equipment} onChange={set('equipment')} disabled={!recipe.equipment} />
            <Row label="Method" value={o.method} onChange={set('method')} disabled={!recipe.steps} />
            <Row label="My notes" sub="Private tweaks stay private unless you switch this on" value={o.notes} onChange={set('notes')} disabled={!recipe.notes} />
            <Row label="Marathi / Hindi ingredient names" value={o.languages} onChange={set('languages')} disabled={!hasLang} />
          </ScrollView>
          <View style={{ gap: space.s, marginTop: space.m }}>
            <Btn icon="share-outline" label="Share pretty link" onPress={sendLink} />
            <View style={{ flexDirection: 'row', gap: space.s }}>
              <Btn kind="outline" icon="copy-outline" label="Copy link" onPress={copy} style={{ flex: 1 }} />
              <Btn kind="outline" icon="chatbox-outline" label="Share as text" onPress={sendText} style={{ flex: 1 }} />
            </View>
            {msg ? <Text accessibilityLiveRegion="polite" style={{ color: t.ok, fontWeight: '600' }}>{msg}</Text> : null}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
