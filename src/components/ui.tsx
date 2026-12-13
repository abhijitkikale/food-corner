import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { radius, space, useTheme } from '../theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Btn({ label, onPress, kind = 'solid', icon, style, disabled }: {
  label: string; onPress: () => void; kind?: 'solid' | 'outline' | 'plain'; icon?: IconName; style?: StyleProp<ViewStyle>; disabled?: boolean;
}) {
  const t = useTheme();
  const solid = kind === 'solid';
  const fg = solid ? t.onAccent : t.accent;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: solid ? t.accent : 'transparent', borderColor: kind === 'plain' ? 'transparent' : t.accent, opacity: disabled ? 0.5 : pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={[s.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      onPress={onPress}
      style={({ pressed }) => [s.chip, { backgroundColor: on ? t.accent : t.chip, borderColor: on ? t.accent : t.line, opacity: pressed ? 0.7 : 1 }]}>
      <Text style={[s.chipText, { color: on ? t.onAccent : t.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function Pill({ text, tone }: { text: string; tone?: 'ok' }) {
  const t = useTheme();
  return (
    <View style={[s.pill, { backgroundColor: t.glass }]}>
      <Text style={[s.pillText, { color: tone === 'ok' ? t.ok : t.ink }]}>{text}</Text>
    </View>
  );
}

export function Label({ children }: { children: string }) {
  const t = useTheme();
  return <Text style={[s.label, { color: t.mute }]}>{children}</Text>;
}

export function Input(props: TextInputProps & { multiline?: boolean }) {
  const t = useTheme();
  return (
    <TextInput
      placeholderTextColor={t.mute}
      {...props}
      style={[s.input, { backgroundColor: t.card, borderColor: t.line, color: t.ink, minHeight: props.multiline ? 110 : 48, textAlignVertical: props.multiline ? 'top' : 'center' }, props.style]}
    />
  );
}

export function Check({ label, sub, on, onPress, plain }: { label: string; sub?: string; on: boolean; onPress: () => void; plain?: boolean }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={onPress} style={({ pressed }) => [s.check, { borderBottomColor: t.line, opacity: pressed ? 0.7 : 1 }]}>
      <Ionicons name={on ? 'checkbox' : 'square-outline'} size={26} color={on ? t.accent : t.mute} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: on && !plain ? t.mute : t.ink, fontSize: 16, textDecorationLine: on && !plain ? 'line-through' : 'none' }}>{label}</Text>
        {sub ? <Text style={{ color: t.mute, fontSize: 12 }}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

export const H = ({ children }: { children: string }) => {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.xl, marginBottom: space.s }}>
      <View style={{ width: 6, height: 22, borderRadius: 3, backgroundColor: t.accent }} />
      <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 19, fontWeight: '700' }}>{children}</Text>
    </View>
  );
};

/** A soft pastel surface. Always holds dark ink text. */
export function Panel({ tint, children, style }: { tint: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ backgroundColor: tint, borderRadius: radius.l, paddingHorizontal: space.l, paddingVertical: space.s }, style]}>{children}</View>;
}

/** Rounded pastel header block used at the top of each tab. */
export function Banner({ tint, children }: { tint: string; children: React.ReactNode }) {
  return <View style={{ backgroundColor: tint, borderRadius: radius.xl, padding: space.l, marginHorizontal: space.l, marginTop: space.s }}>{children}</View>;
}

const s = StyleSheet.create({
  btn: { minHeight: 48, paddingHorizontal: space.l, borderRadius: radius.m, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s },
  btnText: { fontSize: 16, fontWeight: '600' },
  chip: { minHeight: 36, paddingHorizontal: space.m, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1 },
  chipText: { fontSize: 14, fontWeight: '500' },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  pillText: { fontSize: 12, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '600', marginTop: space.l, marginBottom: space.xs },
  input: { borderWidth: 1, borderRadius: radius.m, paddingHorizontal: space.m, paddingVertical: space.m, fontSize: 16 },
  check: { flexDirection: 'row', gap: space.m, alignItems: 'flex-start', paddingVertical: space.m, minHeight: 48, borderBottomWidth: StyleSheet.hairlineWidth },
});
