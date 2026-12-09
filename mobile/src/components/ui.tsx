import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type TextProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, F } from '@/constants/theme';
import { MiniPlayer } from './mini-player';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export const Icon = ({ name, size = 20, color = C.text }: { name: IconName; size?: number; color?: string }) => (
  <Ionicons name={name} size={size} color={color} />
);

export function T({ style, variant = 'body', ...p }: TextProps & { variant?: 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'label' | 'quote' | 'bold' }) {
  return <Text {...p} style={[s.base, s[variant], style]} />;
}

export function Screen({ children, scroll = true, footer }: { children: ReactNode; scroll?: boolean; footer?: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      {scroll ? (
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 32, gap: 16 }} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, padding: 18, gap: 16 }}>{children}</View>
      )}
      {footer}
      <MiniPlayer />
    </SafeAreaView>
  );
}

export const Card = ({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) => (
  <View style={[{ backgroundColor: C.card, borderRadius: 22, padding: 16, gap: 12 }, style]}>{children}</View>
);

export function Btn({ label, onPress, kind = 'primary', icon, style, a11y }: {
  label: string; onPress?: () => void; kind?: 'primary' | 'ghost' | 'done' | 'light' | 'live'; icon?: IconName; style?: ViewStyle; a11y?: string;
}) {
  const k = {
    primary: { bg: C.sky, fg: C.bg, border: 'transparent' },
    ghost: { bg: 'transparent', fg: C.text, border: C.line2 },
    done: { bg: 'rgba(54,224,165,0.16)', fg: C.mint, border: 'transparent' },
    light: { bg: C.text, fg: C.bg, border: 'transparent' },
    live: { bg: C.live, fg: '#fff', border: 'transparent' },
  }[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y || label} onPress={onPress}
      style={({ pressed }) => [{ minHeight: 46, borderRadius: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: k.bg, borderWidth: 1, borderColor: k.border, opacity: pressed ? 0.75 : 1 }, style]}>
      {icon ? <Icon name={icon} size={18} color={k.fg} /> : null}
      <Text style={{ color: k.fg, fontFamily: F.bodyB, fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function RoundBtn({ icon, onPress, label, badge, size = 44, bg = C.card, color = C.text }: {
  icon: IconName; onPress?: () => void; label: string; badge?: number; size?: number; bg?: string; color?: string;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Icon name={icon} size={size * 0.48} color={color} />
      {badge ? (
        <View style={{ position: 'absolute', top: 5, right: 5, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: C.live, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
          <Text style={{ color: '#fff', fontSize: 10, fontFamily: F.bodyB }}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label} onPress={() => onChange(!value)}
      style={{ width: 52, height: 32, borderRadius: 16, padding: 3, backgroundColor: value ? C.sky : 'rgba(255,255,255,0.16)', alignItems: value ? 'flex-end' : 'flex-start' }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff' }} />
    </Pressable>
  );
}

export const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
    style={{ minHeight: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center', backgroundColor: on ? C.text : 'transparent', borderWidth: on ? 0 : 1, borderColor: C.line2 }}>
    <Text style={{ color: on ? C.bg : C.text, fontFamily: F.bodyB, fontSize: 13 }}>{label}</Text>
  </Pressable>
);

export const Eyebrow = ({ children, color = C.sky2 }: { children: ReactNode; color?: string }) => (
  <Text style={{ fontFamily: F.bodyB, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color }}>{children}</Text>
);

export const Row = ({ children, style }: { children: ReactNode; style?: ViewStyle }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style]}>{children}</View>
);

const s = StyleSheet.create({
  base: { color: C.text, fontFamily: F.body, fontSize: 15 },
  h1: { fontFamily: F.display, fontSize: 28, lineHeight: 32 },
  h2: { fontFamily: F.display, fontSize: 20, lineHeight: 25 },
  h3: { fontFamily: F.bodyB, fontSize: 16, lineHeight: 21 },
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 18, color: C.muted },
  label: { fontSize: 12, color: C.muted },
  quote: { fontFamily: F.serif, fontSize: 22, lineHeight: 26 },
  bold: { fontFamily: F.bodyB },
});
