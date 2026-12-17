// 공통 부품: 화면 틀, 헤더, 카드, 버튼, 칩, 토글, 슬라이더, 시트, 토스트
import React, { useRef, useState } from 'react';
import { gz } from '../lib/screen';
import { Animated, Easing, LayoutChangeEvent, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CloverThumb, MintClover, SH } from './fig';
import { colors, fonts, radius, SCREEN_PAD, shadow, type } from '../theme';
import { Portal } from './Portal';
import { Chevron, Mark } from './icons';
import { useApp } from '../state/AppState';

// 피그마 프레임 기준: 위 59px(상태 표시줄) · 좌우 28px · 아래 버튼은 바닥에서 34px
export function useTopInset() { const i = useSafeAreaInsets(); return i.top > 0 ? i.top : 59; }
export function Screen({ children, scroll = false, footer, bg = colors.bg, style, pad = SCREEN_PAD }: {
  children: React.ReactNode; scroll?: boolean; footer?: React.ReactNode; bg?: string; style?: ViewStyle; pad?: number;
}) {
  const top = useTopInset(); const bottom = Math.max(useSafeAreaInsets().bottom, 0);
  const body = scroll
    ? <ScrollView contentContainerStyle={[{ paddingHorizontal: pad, paddingTop: top, paddingBottom: 32 }, style]} showsVerticalScrollIndicator={false}>{children}</ScrollView>
    : <View style={[{ flex: 1, paddingHorizontal: pad, paddingTop: top }, style]}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      {body}
      {footer ? <View style={{ paddingHorizontal: pad, paddingBottom: bottom + 26, paddingTop: 10, gap: 12 }}>{footer}</View> : null}
    </View>
  );
}

// 상단 ← ✣ 줄은 탭바처럼 화면 위에 고정돼요 (스크롤해도 그대로) — 웹은 sticky, 위 상태바 영역까지 흰 배경으로 덮어요
export function usePinTop(): any {
  const top = useTopInset();
  if (Platform.OS !== 'web') return null;
  return { position: 'sticky', top: 0, zIndex: 20, marginTop: -top, paddingTop: top, height: 27 + top, marginHorizontal: -40, paddingHorizontal: 40, backgroundColor: '#FFFFFF' };
}

// ←  ✣  (뒤로 + 홈 클로버) — 피그마 Frame 91
export function TopBar({ onBack, right, showBack = true }: { onBack?: () => void; right?: React.ReactNode; showBack?: boolean }) {
  const { back, reset } = useApp();
  const pin = usePinTop();
  return (
    <View style={[st.topBar, pin]}>
      <View style={st.row}>
        {showBack ? <Pressable hitSlop={12} onPress={onBack ?? back} style={{ marginRight: 18 }} accessibilityLabel="뒤로"><Text style={{ fontFamily: fonts.semibold, fontSize: 19, lineHeight: 27, letterSpacing: -0.19, color: '#111' }}>←</Text></Pressable> : null}
        <Pressable hitSlop={8} onPress={() => reset({ name: 'calendar' })} accessibilityLabel="홈"><MintClover size={24} /></Pressable>
      </View>
      {right}
    </View>
  );
}

// NEW / 새 일정 — 라벨 SUIT 14 (자간 8%) + 제목 에스코어드림 Medium 35
export function Hero({ label, title, sub, style }: { label?: string; title: string; sub?: string; style?: ViewStyle }) {
  return (
    <View style={[{ marginBottom: 26 }, style]}>
      {label ? <Text style={{ fontFamily: fonts.regular, fontSize: 14, letterSpacing: 1.1, color: '#000', marginBottom: 6 }}>{label}</Text> : null}
      <Text style={{ fontFamily: fonts.title, fontSize: 35, lineHeight: 44, color: '#000' }}>{title}</Text>
      {sub ? <Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: '#000', marginTop: 12 }}>{sub}</Text> : null}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void }) {
  const C = onPress ? Pressable : View;
  return <C onPress={onPress} style={[st.card, style]}>{children}</C>;
}
export const Divider = ({ style }: { style?: ViewStyle }) => <View style={[{ height: 0.5, backgroundColor: 'rgba(0,0,0,0.3)' }, style]} />;

export function Row({ label, value, right, onPress, valueColor, chevron = !!onPress, labelStyle, valueStyle }: {
  label: string; value?: string; right?: React.ReactNode; onPress?: () => void; valueColor?: string; chevron?: boolean; labelStyle?: TextStyle; valueStyle?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={st.rowItem}>
      <Text style={[{ fontFamily: fonts.regular, fontSize: 15, color: '#000', flex: 1 }, labelStyle]}>{label}</Text>
      {value ? <Text style={{ fontFamily: valueStyle ? fonts.bold : fonts.regular, fontSize: 15, color: valueColor ?? '#000' }}>{value}</Text> : null}
      {right}
      {chevron ? <View style={{ marginLeft: 8 }}><Chevron size={12} /></View> : null}
    </Pressable>
  );
}
export function Rows({ items }: { items: React.ReactNode[] }) {
  return <>{items.map((it, i) => <View key={i}>{i ? <Divider /> : null}{it}</View>)}</>;
}
export const Section = ({ title, children, style }: { title: string; children: React.ReactNode; style?: ViewStyle }) => (
  <View style={[{ marginBottom: 33 }, style]}><Text style={{ fontFamily: fonts.medium, fontSize: 13, color: '#000', marginBottom: 7, marginLeft: 1 }}>{title}</Text>{children}</View>
);

type BtnKind = 'primary' | 'mint' | 'secondary' | 'ghost';
// 피그마 Frame 52: 검정 337×55, 민트 안쪽 빛, 글자 에스코어드림 Medium 15

// 아이폰 사파리·홈 화면 앱: 톡 했을 때 브라우저가 클릭을 안 보내는 경우가 있어서,
// 손가락을 뗀 순간(움직임 10px 이내)에 바로 실행하고 뒤따르는 클릭은 막아요. 마우스는 원래대로 클릭으로 동작해요.
export function useTap(onPress?: () => void, disabled?: boolean) {
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const fn = useRef(onPress); fn.current = onPress;
  if (Platform.OS !== 'web') return {};
  return {
    onTouchStart: (e: any) => { const t = e.nativeEvent.touches?.[0] ?? e.nativeEvent; start.current = { x: t.clientX ?? t.pageX, y: t.clientY ?? t.pageY, t: Date.now() }; },
    onTouchEnd: (e: any) => {
      const s = start.current; start.current = null; if (!s || disabled || !fn.current) return;
      const t = e.nativeEvent.changedTouches?.[0] ?? e.nativeEvent; const x = t.clientX ?? t.pageX, y = t.clientY ?? t.pageY;
      if (Math.hypot(x - s.x, y - s.y) > 10 || Date.now() - s.t > 1200) return;
      if (e.cancelable !== false) e.preventDefault?.();
      fn.current();
    },
    onTouchCancel: () => { start.current = null; },
  } as any;
}
export function Button({ label, onPress, kind = 'primary', disabled, style, right }: { label: string; onPress?: () => void; kind?: BtnKind; disabled?: boolean; style?: ViewStyle; right?: React.ReactNode }) {
  const bg = { primary: '#000000', mint: colors.mint, secondary: '#FBFBFB', ghost: 'transparent' }[kind];
  const fg = { primary: colors.white, mint: '#111', secondary: '#111', ghost: '#111' }[kind];
  const bs = kind === 'primary' ? SH.chipOn : kind === 'ghost' ? undefined : SH.chip;
  return (
    <Pressable onPress={onPress} disabled={disabled} {...useTap(onPress, disabled)} style={({ pressed }) => [st.btn, { backgroundColor: bg, opacity: disabled ? 0.35 : pressed ? 0.85 : 1, borderWidth: kind === 'ghost' ? 0 : 1, borderColor: kind === 'primary' ? 'rgba(168,255,246,0.1)' : 'rgba(17,17,17,0.07)' }, bs ? ({ boxShadow: bs } as any) : null, style]}>
      <Text style={{ fontFamily: fonts.title, fontSize: 15, color: fg }}>{label}</Text>
      {right}
    </Pressable>
  );
}
// 분홍 밑줄 글자 링크 (직접 조정할게요 · 되돌리기 · 왜 부족한가요?)
export function TextLink({ label, onPress, color = colors.magenta, style }: { label: string; onPress: () => void; color?: string; style?: ViewStyle }) {
  return <Pressable onPress={onPress} hitSlop={8} {...useTap(onPress)} style={[{ alignSelf: 'center', paddingVertical: 6 }, style]}><Text style={{ fontFamily: fonts.regular, fontSize: 14, color, textDecorationLine: 'underline' }}>{label}</Text></Pressable>;
}
// 피그마 칩: 높이 29, r14.5, SUIT Medium 14 / 선택 = 검정 + 민트 글자 + 민트 안쪽 빛
export function Pill({ label, selected, onPress, style, small }: { label: string; selected?: boolean; onPress?: () => void; style?: ViewStyle; small?: boolean }) {
  return (
    <Pressable onPress={onPress} {...useTap(onPress)} style={[st.pill, small && { height: 25, paddingHorizontal: 10 }, selected ? { backgroundColor: '#111111', borderColor: 'rgba(168,255,246,0.1)' } : { backgroundColor: '#FBFBFB' }, { boxShadow: selected ? SH.chipOn : SH.chip } as any, style]}>
      <Text style={{ fontFamily: fonts.medium, fontSize: small ? 12 : 14, color: selected ? colors.mint : '#000' }}>{label}</Text>
    </Pressable>
  );
}
// 피그마 switch: 44×26, 꺼짐 = #111 12%, 손잡이 20
export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }}
      style={[st.toggle, { backgroundColor: value ? colors.mint : 'rgba(17,17,17,0.12)' }]}>
      <View style={[st.knob, { left: value ? 21 : 3 }]} />
    </Pressable>
  );
}

// 피그마 슬라이더: 회색 7px 트랙 + 민트 채움 + 클로버 손잡이
export function Slider({ value, min, max, step = 0.5, onChange }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  const [w, setW] = useState(1); const startV = useRef(value);
  const frac = (value - min) / (max - min);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => { const x = e.nativeEvent.locationX == null ? null : gz(e.nativeEvent.locationX); if (x != null && wRef.current > 1) { const raw = min + (x / wRef.current) * (max - min); onChangeRef.current(clamp(Math.round(raw / step) * step, min, max)); startV.current = clamp(Math.round(raw / step) * step, min, max); } else startV.current = valueRef.current; },
    onPanResponderMove: (_, g) => { const raw = startV.current + (gz(g.dx) / wRef.current) * (max - min); onChangeRef.current(clamp(Math.round(raw / step) * step, min, max)); },
  })).current;
  const valueRef = useRef(value); valueRef.current = value; const wRef = useRef(w); wRef.current = w; const onChangeRef = useRef(onChange); onChangeRef.current = onChange;
  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ height: 32, justifyContent: 'center' }} {...pan.panHandlers}>
      <View style={st.track} />
      <View style={[st.track, { backgroundColor: colors.mint, width: Math.max(7, frac * w), right: undefined }]} />
      <View pointerEvents="none" style={[st.thumb, { left: frac * w - 18 }]}><CloverThumb /></View>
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

// 아래에서 올라오는 시트 — 모든 시트가 같은 모양(피그마 T-06a: 위 모서리 28 · 손잡이 40×5 · 좌우 24 · 뒤 어둡게 45%)
// 부드럽게 아래에서 위로 올라오고(0.32초), 닫을 때는 아래로 내려가요. 웹에서는 폰 화면 전체(아래 버튼까지)를 덮어요.
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const [shown, setShown] = React.useState(visible);
  const y = React.useRef(new Animated.Value(visible ? 0 : 1)).current;
  const last = React.useRef<React.ReactNode>(children);
  if (visible) last.current = children;
  React.useEffect(() => {
    if (visible) { setShown(true); y.setValue(1); Animated.timing(y, { toValue: 0, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }
    else if (shown) Animated.timing(y, { toValue: 1, duration: 240, easing: Easing.in(Easing.cubic), useNativeDriver: false }).start(() => setShown(false));
  }, [visible]);
  if (!shown && !visible) return null;
  const body = (
    <View style={[StyleSheet.absoluteFill, { zIndex: 1000, justifyContent: 'flex-end' }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)', opacity: y.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[st.sheet, { transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [0, 600] }) }] }]}>
        <View style={st.handle} />{visible ? children : last.current}
      </Animated.View>
    </View>
  );
  if (Platform.OS === 'web') return <Portal>{body}</Portal>;
  return <Modal visible transparent animationType="none" onRequestClose={onClose}>{body}</Modal>;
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
export function FieldLabel({ children }: { children: string }) { return <Text style={{ fontFamily: fonts.light, fontSize: 14, lineHeight: 17, color: '#000', marginBottom: 11 }}>{children}</Text>; }

export const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 27, marginBottom: 25 },
  card: { backgroundColor: '#FBFBFB', borderRadius: 13, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', paddingHorizontal: 15, paddingVertical: 12, boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 2px 6px rgba(0,0,0,0.16)' } as any,
  rowItem: { flexDirection: 'row', alignItems: 'center', minHeight: 54 },
  btn: { height: 55, borderRadius: 27.5, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  pill: { height: 29, borderRadius: 14.5, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center' },
  toggle: { width: 44, height: 26, borderRadius: 13, justifyContent: 'center' },
  knob: { position: 'absolute', width: 20, height: 20, borderRadius: 10, backgroundColor: colors.white, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
  track: { position: 'absolute', left: 0, right: 0, height: 7, borderRadius: 3.5, backgroundColor: '#E2E2E2' },
  thumb: { position: 'absolute', width: 36, height: 36, top: -2 },
  circle: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.black, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingBottom: 34, paddingTop: 10 } as any,
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#DCDCE2', marginBottom: 16 },
  toastWrap: { position: 'absolute', left: 0, right: 0, bottom: 110, alignItems: 'center', paddingHorizontal: 24 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.black, borderRadius: radius.pill, paddingHorizontal: 20, paddingVertical: 13, maxWidth: 360, borderWidth: 1, borderColor: 'rgba(168,255,246,0.3)' },
});
