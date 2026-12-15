// 공통 부품: 화면 틀, 헤더, 카드, 버튼, 칩, 토글, 슬라이더, 시트, 토스트
import React, { useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius, SCREEN_PAD, shadow, type } from '../theme';
import { Chevron, Mark } from './icons';
import { useApp } from '../state/AppState';

export function Screen({ children, scroll = false, footer, bg = colors.bg, style, pad = SCREEN_PAD }: {
  children: React.ReactNode; scroll?: boolean; footer?: React.ReactNode; bg?: string; style?: ViewStyle; pad?: number;
}) {
  const body = scroll
    ? <ScrollView contentContainerStyle={[{ paddingHorizontal: pad, paddingBottom: 32 }, style]} showsVerticalScrollIndicator={false}>{children}</ScrollView>
    : <View style={[{ flex: 1, paddingHorizontal: pad }, style]}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={['top', 'bottom']}>
      {body}
      {footer ? <View style={{ paddingHorizontal: pad, paddingBottom: 8, paddingTop: 8, gap: 10 }}>{footer}</View> : null}
    </SafeAreaView>
  );
}

// ‹  ✣  (뒤로 + 홈 마크)
export function TopBar({ onBack, right, showBack = true }: { onBack?: () => void; right?: React.ReactNode; showBack?: boolean }) {
  const { back, reset } = useApp();
  return (
    <View style={st.topBar}>
      <View style={st.row}>
        {showBack ? <Pressable hitSlop={12} onPress={onBack ?? back} style={{ marginRight: 14 }} accessibilityLabel="뒤로"><Chevron dir="left" size={18} /></Pressable> : null}
        <Pressable hitSlop={8} onPress={() => reset({ name: 'calendar' })} accessibilityLabel="홈"><Mark size={24} /></Pressable>
      </View>
      {right}
    </View>
  );
}

export function Hero({ label, title, sub, style }: { label?: string; title: string; sub?: string; style?: ViewStyle }) {
  return (
    <View style={[{ marginBottom: 22 }, style]}>
      {label ? <Text style={[type.label, { marginBottom: 6 }]}>{label}</Text> : null}
      <Text style={type.hero}>{title}</Text>
      {sub ? <Text style={[type.small, { color: colors.gray, marginTop: 8 }]}>{sub}</Text> : null}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void }) {
  const C = onPress ? Pressable : View;
  return <C onPress={onPress} style={[st.card, style]}>{children}</C>;
}
export const Divider = ({ style }: { style?: ViewStyle }) => <View style={[{ height: StyleSheet.hairlineWidth * 1.5, backgroundColor: colors.black, opacity: 0.85 }, style]} />;

export function Row({ label, value, right, onPress, valueColor, chevron = !!onPress, labelStyle }: {
  label: string; value?: string; right?: React.ReactNode; onPress?: () => void; valueColor?: string; chevron?: boolean; labelStyle?: TextStyle;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={st.rowItem}>
      <Text style={[type.body, { flex: 1 }, labelStyle]}>{label}</Text>
      {value ? <Text style={[type.body, { color: valueColor ?? colors.black }]}>{value}</Text> : null}
      {right}
      {chevron ? <View style={{ marginLeft: 8 }}><Chevron size={12} /></View> : null}
    </Pressable>
  );
}
export function Rows({ items }: { items: React.ReactNode[] }) {
  return <>{items.map((it, i) => <View key={i}>{i ? <Divider /> : null}{it}</View>)}</>;
}
export const Section = ({ title, children, style }: { title: string; children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[{ marginBottom: 22 }, style]}><Text style={[type.small, { fontFamily: fonts.medium, marginBottom: 10 }]}>{title}</Text>{children}</View>
);

type BtnKind = 'primary' | 'mint' | 'secondary' | 'ghost';
export function Button({ label, onPress, kind = 'primary', disabled, style, right }: { label: string; onPress?: () => void; kind?: BtnKind; disabled?: boolean; style?: ViewStyle; right?: React.ReactNode }) {
  const bg = { primary: colors.black, mint: colors.mint, secondary: colors.white, ghost: 'transparent' }[kind];
  const fg = { primary: colors.white, mint: colors.black, secondary: colors.black, ghost: colors.black }[kind];
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [st.btn, { backgroundColor: bg, opacity: disabled ? 0.35 : pressed ? 0.85 : 1 },
      kind === 'primary' && { borderWidth: 1, borderColor: colors.mintLight }, kind !== 'ghost' && shadow, style]}>
      <Text style={{ fontFamily: fonts.title, fontSize: 15, color: fg }}>{label}</Text>
      {right}
    </Pressable>
  );
}
export function TextLink({ label, onPress, color = colors.black, style }: { label: string; onPress: () => void; color?: string; style?: ViewStyle }) {
  return <Pressable onPress={onPress} hitSlop={8} style={[{ alignSelf: 'center', paddingVertical: 6 }, style]}><Text style={[type.small, { color, textDecorationLine: 'underline' }]}>{label}</Text></Pressable>;
}
export function Pill({ label, selected, onPress, style, small }: { label: string; selected?: boolean; onPress?: () => void; style?: ViewStyle; small?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[st.pill, small && { paddingHorizontal: 12, paddingVertical: 5 }, selected ? { backgroundColor: colors.black, borderColor: colors.mintLight } : { backgroundColor: colors.surface }, shadow, style]}>
      <Text style={{ fontFamily: fonts.medium, fontSize: small ? 12 : 13, color: selected ? colors.mint : colors.black }}>{label}</Text>
    </Pressable>
  );
}
export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }}
      style={[st.toggle, { backgroundColor: value ? colors.mint : '#D6D4CD' }]}>
      <View style={[st.knob, { left: value ? 22 : 2 }]} />
    </Pressable>
  );
}

// 가로 슬라이더 (민트 트랙 + 흰 손잡이)
export function Slider({ value, min, max, step = 0.5, onChange }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  const [w, setW] = useState(1); const startV = useRef(value);
  const frac = (value - min) / (max - min);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { startV.current = valueRef.current; },
    onPanResponderMove: (_, g) => { const raw = startV.current + (g.dx / wRef.current) * (max - min); onChangeRef.current(clamp(Math.round(raw / step) * step, min, max)); },
  })).current;
  const valueRef = useRef(value); valueRef.current = value; const wRef = useRef(w); wRef.current = w; const onChangeRef = useRef(onChange); onChangeRef.current = onChange;
  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ height: 30, justifyContent: 'center' }} {...pan.panHandlers}>
      <View style={st.track} />
      <View style={[st.track, { backgroundColor: colors.mint, width: Math.max(0, frac * w) }]} />
      <View style={[st.thumb, { left: frac * w - 11 }]} />
    </View>
  );
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function Stepper({ value, onChange, min = 0, max = 24, step = 0.5, unit = '시간', big }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; unit?: string; big?: boolean }) {
  return (
    <View style={[st.row, { justifyContent: 'space-between' }]}>
      <Pressable style={st.circle} onPress={() => onChange(clamp(value - step, min, max))} accessibilityLabel="줄이기"><Text style={type.title}>−</Text></Pressable>
      <View style={[st.row, { alignItems: 'baseline', gap: 4 }]}>
        <Text style={big ? { fontFamily: 'Montserrat_400Regular', fontSize: 64, color: colors.black } : type.title}>{value}</Text>
        <Text style={type.subtitle}>{unit}</Text>
      </View>
      <Pressable style={st.circle} onPress={() => onChange(clamp(value + step, min, max))} accessibilityLabel="늘리기"><Text style={type.title}>+</Text></Pressable>
    </View>
  );
}

export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  if (Platform.OS === 'web') {
    // 웹 데모에서는 Modal이 브라우저 전체를 덮어서, 폰 틀 안에서만 뜨도록 겹쳐 그려요
    if (!visible) return null;
    return (
      <View style={[StyleSheet.absoluteFill, { zIndex: 50 }]}>
        <Pressable style={{ flex: 1, backgroundColor: colors.dim }} onPress={onClose} />
        <View style={st.sheet}><View style={st.handle} />{children}</View>
      </View>
    );
  }
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: colors.dim }} onPress={onClose} />
      <View style={st.sheet}><View style={st.handle} />{children}</View>
    </Modal>
  );
}

export function ToastHost() {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={st.toastWrap}>
      <View style={st.toast}>
        <Text style={[type.small, { color: colors.white, flex: 1 }]}>{toast.message}</Text>
        {toast.action ? <Pressable onPress={toast.action.onPress}><Text style={[type.small, { color: colors.mint, fontFamily: fonts.semibold }]}>{toast.action.label}</Text></Pressable> : null}
      </View>
    </View>
  );
}

// 입력칸 (라벨 + 밑줄)
export function FieldLabel({ children }: { children: string }) { return <Text style={[type.caption, { color: colors.black, marginBottom: 6 }]}>{children}</Text>; }

export const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 44, marginBottom: 18 },
  card: { backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(17,17,17,0.25)', paddingHorizontal: 16, paddingVertical: 4, ...shadow },
  rowItem: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  btn: { height: 55, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  pill: { borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(17,17,17,0.06)', paddingHorizontal: 14, paddingVertical: 7 },
  toggle: { width: 51, height: 31, borderRadius: 16, justifyContent: 'center' },
  knob: { position: 'absolute', width: 27, height: 27, borderRadius: 14, backgroundColor: colors.white, ...shadow },
  track: { position: 'absolute', left: 0, right: 0, height: 6, borderRadius: 3, backgroundColor: '#E4E3DF' },
  thumb: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: colors.white, ...shadow },
  circle: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.black, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingHorizontal: SCREEN_PAD, paddingBottom: 34, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#D6D4CD', marginBottom: 18 },
  toastWrap: { position: 'absolute', left: 0, right: 0, bottom: 110, alignItems: 'center', paddingHorizontal: 24 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.black, borderRadius: radius.pill, paddingHorizontal: 20, paddingVertical: 13, maxWidth: 360, borderWidth: 1, borderColor: 'rgba(168,255,246,0.3)' },
});
