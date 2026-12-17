// 시간 다이얼 — 위아래로 끌거나(터치) 마우스 휠을 돌리면 값이 한 칸씩 돌아가요. 칸을 눌러도 바로 골라져요.
import React, { useEffect, useRef, useState } from 'react';
import { gz } from '../lib/screen';
import { Animated, PanResponder, Platform, Pressable, Text, View } from 'react-native';
import { colors, fonts } from '../theme';

const ROW = 24, MID = 36;
export function WheelCol({ items, idx, onPick, w, loop = true }: { items: string[]; idx: number; onPick: (i: number) => void; w: number; loop?: boolean }) {
  const n = items.length;
  const norm = (k: number) => (loop ? ((k % n) + n) % n : Math.max(0, Math.min(n - 1, k)));
  const cur = useRef(idx); cur.current = idx;
  const pick = useRef(onPick); pick.current = onPick;
  const start = useRef(idx);
  const off = useRef(new Animated.Value(0)).current;
  const [drag, setDrag] = useState(false);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dy) > 4,
    onPanResponderGrant: () => { start.current = cur.current; setDrag(true); },
    onPanResponderMove: (_, g) => {
      const steps = Math.round(-gz(g.dy) / ROW);
      const k = norm(start.current + steps);
      if (k !== cur.current) pick.current(k);
      off.setValue(gz(g.dy) + steps * ROW);
    },
    onPanResponderRelease: () => { setDrag(false); Animated.spring(off, { toValue: 0, useNativeDriver: false, friction: 7 }).start(); },
    onPanResponderTerminate: () => { setDrag(false); off.setValue(0); },
  })).current;
  // 웹: 마우스 휠 / 트랙패드
  const ref = useRef<any>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !ref.current?.addEventListener) return;
    let acc = 0;
    const h = (e: any) => { e.preventDefault(); acc += e.deltaY; while (Math.abs(acc) >= 50) { const s = acc > 0 ? 1 : -1; acc -= 50 * s; pick.current(norm(cur.current + s)); cur.current = norm(cur.current + s); } };
    const el = ref.current; el.addEventListener('wheel', h, { passive: false });
    return () => el.removeEventListener('wheel', h);
  }, []);
  return (
    <View ref={ref} {...pan.panHandlers} style={{ width: w, height: ROW * 4 + MID, overflow: 'hidden', alignItems: 'center', cursor: 'ns-resize', userSelect: 'none', touchAction: 'none' } as any}>
      <Animated.View style={{ alignItems: 'center', transform: [{ translateY: off }] }}>
        {[-2, -1, 0, 1, 2].map(o => {
          const k = loop ? norm(idx + o) : idx + o; const has = k >= 0 && k < n;
          return (
            <Pressable key={o} disabled={!has || drag} onPress={() => has && onPick(k)} style={{ height: o === 0 ? MID : ROW, justifyContent: 'center' }}>
              <Text style={{ fontFamily: o === 0 ? fonts.semibold : fonts.regular, fontSize: o === 0 ? 17 : 13, color: colors.black, opacity: has ? [0.2, 0.4, 1, 0.4, 0.2][o + 2] : 0 }}>{has ? items[k] : ' '}</Text>
            </Pressable>
          );
        })}
      </Animated.View>
    </View>
  );
}
