// F 일정 상세 · 완료 기록
import React, { useEffect, useRef, useState } from 'react';
import { gz } from '../lib/screen';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Divider, Pill, Row, Screen, Sheet, Slider, TextLink, TopBar, useTopInset } from '../components/ui';
import { MintClover, SH, TightStar4 } from '../components/fig';
import { DangerStar, TightStar } from '../components/icons';
import { DominoArt, DominoType } from '../components/Domino';
import { colors, fonts, shadow, type } from '../theme';
import { useApp } from '../state/AppState';
import { KeyDomino } from './Chain';
import { fmtH, paceFor, toHours } from '../lib/chain';
import { dateOf, dotDate, timeOf, wdKo } from '../lib/time';

// 상세 아이콘 굴러가기 B (229:1947 → 329:255 → 298:4660)
function RollIcons() {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(p, { toValue: 2, duration: 900, delay: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: false }).start(); }, []);
  const sx = p.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 9, 33] });
  const sr = p.interpolate({ inputRange: [0, 1, 2], outputRange: ['0deg', '42deg', '150deg'] });
  const cx = p.interpolate({ inputRange: [0, 1, 1.4, 2], outputRange: [0, 0, 6, 37] });
  const cr = p.interpolate({ inputRange: [0, 1, 2], outputRange: ['0deg', '0deg', '-85deg'] });
  return (
    <View style={{ width: 130, height: 25 }}>
      <View style={{ position: 'absolute', left: 0 }}><MintClover size={25} /></View>
      <Animated.View style={{ position: 'absolute', left: 28, transform: [{ translateX: sx }, { rotate: sr }] }}><TightStar4 size={24} /></Animated.View>
      <Animated.View style={{ position: 'absolute', left: 62, top: 1, width: 23, height: 23, borderRadius: 11.5, backgroundColor: colors.magenta, transform: [{ translateX: cx }, { rotate: cr }] }} />
    </View>
  );
}

export function DetailScreen({ id }: { id: string }) {
  const { events, statuses, navigate, back, deleteEvent, showToast, updateEvent } = useApp();
  const [confirm, setConfirm] = useState(false);
  const ev = events.find(e => e.id === id);
  if (!ev) return <Screen><TopBar /><Text style={type.title}>일정을 찾을 수 없어요</Text></Screen>;
  const s = statuses.find(x => x.task.id === id); const isTask = ev.kind === 'assignment';
  const later = statuses.filter(x => x.task.id !== id && s && toHours(x.task.deadline!) > toHours(s.task.deadline!)).slice(0, 1);
  return (
    <View style={{ flex: 1 }}>
    <Screen scroll footer={isTask && !ev.done ? <Button label="완료했어요" onPress={() => navigate({ name: 'done', id })} /> : undefined}>
      <TopBar />
      {/* 이름이 길면 두 줄로 내려가고, 아래 항목은 같은 간격 그대로 밀려 내려가요 */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 43, marginBottom: 40 }}>
        <Text style={{ fontFamily: fonts.title, fontSize: 28, lineHeight: 38, color: '#111', flex: 1, marginLeft: 4, marginRight: 14, wordBreak: 'keep-all' } as any}>{ev.title}</Text>
        <Pressable onPress={() => setConfirm(true)} style={[st.badge, { marginTop: 3, boxShadow: SH.chipOn } as any]}><Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.mint }}>삭제</Text></Pressable>
      </View>
      <View style={{ paddingHorizontal: 16 }}>
      <View style={st.hr} />
      {isTask ? <>
        <Row labelStyle={{ fontSize: 16 }} valueStyle label="마감" value={`${dotDate(ev.deadline!)} (${wdKo(ev.deadline!)}) ${timeOf(ev.deadline!)}`} /><View style={st.hr} />
        <Row labelStyle={{ fontSize: 16 }} valueStyle label="필요한 시간" value={s ? `${fmtH(s.needed)}시간 · 약 ${fmtH(Math.max(0, s.remaining))}시간 남음` : `${ev.estimate}시간`} /><View style={st.hr} />
        <Row labelStyle={{ fontSize: 16 }} valueStyle label="중요도" value={ev.importance === 'must' ? '꼭' : '옮길 수 있음'} onPress={() => updateEvent({ ...ev, importance: ev.importance === 'must' ? 'flexible' : 'must' })} />
      </> : <>
        <Row labelStyle={{ fontSize: 16 }} valueStyle label="날짜" value={ev.allDay ? `${dotDate(ev.date!)} 하루 종일` : `${dotDate(ev.start!)} (${wdKo(ev.start!)}) ${timeOf(ev.start!)}–${timeOf(ev.end!)}`} /><View style={st.hr} />
        {ev.place ? <><Row labelStyle={{ fontSize: 16 }} valueStyle label="장소" value={ev.place} /><View style={st.hr} /></> : null}
        <Row labelStyle={{ fontSize: 16 }} valueStyle label="중요도" value={ev.importance === 'must' ? '꼭' : '옮길 수 있음'} onPress={() => updateEvent({ ...ev, importance: ev.importance === 'must' ? 'flexible' : 'must' })} />
      </>}
      <View style={st.hr} />
      </View>
      <Pressable onPress={() => ev.kind === 'class' ? navigate({ name: 'classEdit', id: ev.id }) : navigate({ name: 'add', editId: ev.id })} style={[st.edit, { boxShadow: SH.chip } as any]}><Text style={{ fontFamily: fonts.bold, fontSize: 15, color: '#111' }}>수정하기</Text></Pressable>
      {later.length ? <View style={{ marginTop: 117 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: '#111', marginRight: 13 }}>이 일정이 밀리면 영향을 받아요</Text>
          <RollIcons />
        </View>
        {later.map(l => (
          <Pressable key={l.task.id} onPress={() => navigate({ name: 'detail', id: l.task.id })} style={st.linked}>
            <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: '#fff', width: 68 }}>{dotDate(l.task.deadline!)}</Text>
            <View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, color: '#fff' }}>{l.task.title}</Text><Text style={{ fontFamily: fonts.regular, fontSize: 14, color: '#fff' }}>과제</Text></View>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: '#fff' }}>{fmtH(l.needed)}h</Text>
          </Pressable>
        ))}
      </View> : null}
    </Screen>
      {/* 삭제 확인 (229:2093 confirmSheet) */}
      <Sheet visible={confirm} onClose={() => setConfirm(false)}>
        <Text style={{ fontFamily: fonts.titleRegular, fontSize: 28, lineHeight: 38, letterSpacing: -0.84, color: '#111', marginTop: 30, marginLeft: 4 }}>이 일정을 삭제할까요?</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, letterSpacing: -0.16, color: '#111', marginTop: 12, marginBottom: 32 }}>{ev.kind === 'assignment' ? `${ev.title.split(' ').slice(-1)[0]} 작업 시간도 같이 지워져요.` : '삭제하면 남은 시간을 다시 계산해요.'}</Text>
        <Pressable onPress={() => { setConfirm(false); deleteEvent(id); back(); showToast({ message: '삭제했어요' }); }} style={{ height: 55, borderRadius: 27.5, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)', boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any}><Text style={{ fontFamily: fonts.title, fontSize: 15, color: colors.mint }}>삭제</Text></Pressable>
        <Pressable onPress={() => setConfirm(false)} style={{ marginTop: 7, marginHorizontal: 0.5, height: 56, borderRadius: 999, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', boxShadow: '0px 6px 16px rgba(5,26,23,0.08), 0px 1px 2px rgba(0,0,0,0.04)' } as any}><Text style={{ fontFamily: fonts.title, fontSize: 15, color: '#111' }}>취소</Text></Pressable>
      </Sheet>
    </View>
  );
}

// 완료 기록 도미노 (R-16 · 흔들림 1~6 키프레임: 2번째는 흔들리고 4번째는 통 튀어요 — 한 번만)
// ── R-16 마감 완료 (298:5287) ──
// 모션(한 번만): 369:270 기울기 → 298:5287 (0.7초) → 흔들림 1~6 → 298:5287. 시간은 피그마 프로토타입 그대로.
// [가운데 x, 가운데 y, 시계방향 각도] — 순서: 369:270, 298:5287, 흔들림1, 2, 3, 4, 5, 6, 298:5287
type DKF = [number, number, number];
const DONE_KF: { type: DominoType; f: DKF[] }[] = [
  { type: 'star', f: Array(9).fill([82, 317.5, 0]) },
  { type: 'face', f: [[157, 312.5, 22], [156, 316.5, 0], [161, 316.5, 13], [167.5, 312.5, 17], [157.5, 314.5, -12], [158, 317, 3], [155, 316.5, 0], [156, 316.5, 0], [156, 316.5, 0]] },
  { type: 'penguin', f: [[230, 317, 0], [230, 317, 0], [230, 317, 0], [233.5, 314.5, 4], [229, 317, -1], [230, 317, 0], [230, 317, 0], [230, 317, 0], [230, 317, 0]] },
  { type: 'clover', f: [[302, 295, 0], [302, 316, 0], [302, 316, 0], [302, 290, 0], [302, 316, 0], [302, 306, 0], [302, 316, 0], [302, 313, 0], [302, 316, 0]] },
];
function DoneSlider({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
  const W = 337; const f = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const startX = useRef(0); const cb = useRef(onChange); cb.current = onChange; const lim = useRef({ min, max }); lim.current = { min, max };
  const set = (x: number) => { const r = Math.max(0, Math.min(1, x / W)); const v = lim.current.min + r * (lim.current.max - lim.current.min); cb.current(Math.round(v * 2) / 2); };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: e => { startX.current = gz(e.nativeEvent.locationX); set(startX.current); },
    onPanResponderMove: (_, g) => set(startX.current + gz(g.dx)),
  })).current;
  return (
    <View {...pan.panHandlers} style={{ width: W, height: 26, justifyContent: 'center', cursor: 'pointer' } as any}>
      <View pointerEvents="none" style={{ height: 6, borderRadius: 999, backgroundColor: 'rgba(17,17,17,0.07)' }}><View style={{ width: W * f, height: 6, borderRadius: 999, backgroundColor: colors.mint }} /></View>
      <View pointerEvents="none" style={{ position: 'absolute', left: W * f - 10, top: 3, width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', boxShadow: '0px 2px 6px rgba(5,26,23,0.16)' } as any} />
    </View>
  );
}

export function DoneScreen({ id }: { id: string }) {
  const { events, pace, completeTask, reset, showToast } = useApp();
  const top = useTopInset(); const dy = top - 59;
  const ev = events.find(e => e.id === id);
  const [how, setHow] = useState<'no' | 'little' | 'lot' | null>(null);
  const [actual, setActual] = useState((ev?.estimate ?? 4) * 1.25);
  const k = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const T = (to: number, d: number, e: any) => Animated.timing(k, { toValue: to, duration: d, easing: e, useNativeDriver: false });
    Animated.sequence([
      Animated.delay(250),
      T(1, 700, Easing.inOut(Easing.quad)), Animated.delay(250),
      T(2, 320, Easing.in(Easing.quad)), T(3, 120, Easing.out(Easing.quad)), T(4, 320, Easing.inOut(Easing.quad)),
      T(5, 160, Easing.out(Easing.quad)), T(6, 160, Easing.in(Easing.quad)), T(7, 90, Easing.out(Easing.quad)), T(8, 90, Easing.in(Easing.quad)),
    ]).start();
  }, []);
  if (!ev) return null;
  const est = ev.estimate ?? 4;
  const count = pace.filter(p => p.taskType === ev.taskType).length + 1;
  const pick = (h: 'no' | 'little' | 'lot') => { setHow(h); setActual(h === 'no' ? est : h === 'little' ? est * 1.25 : est * 1.8); };
  const ratio = (how === 'no' || !how ? est : actual) / est;
  const save = (skip?: boolean) => { completeTask(id, skip ? undefined : how === 'no' ? est : actual); reset({ name: 'calendar' }); showToast({ message: `${ev.title} 완료! 내 속도에 반영했어요` }); };
  const A = (y: number) => ({ position: 'absolute' as const, top: y + dy });
  const PILL = (on: boolean) => ({ width: 96, height: 57, borderRadius: 100, alignItems: 'center' as const, justifyContent: 'center' as const, borderWidth: 1, backgroundColor: on ? '#111' : '#FBFBFB', borderColor: on ? 'rgba(168,255,246,0.1)' : 'rgba(17,17,17,0.07)', boxShadow: on ? 'inset 0px 1px 4px #0BD4C0, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' : 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any);
  const tt = ev.taskType ?? '과제';
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={[A(59), { left: 0, right: 0, paddingHorizontal: 28 }]}><TopBar /></View>
      <Text style={[A(131), { left: 28, width: 345, fontFamily: fonts.title, fontSize: 35, lineHeight: 47, letterSpacing: -1.05, color: '#111' }]}>{ev.title}{'\n'}완료했어요</Text>
      {DONE_KF.map((d, i) => <KeyDomino key={d.type} type={d.type} width={56} k={k} frames={d.f} id={`dn${i}`} dy={dy} />)}
      <Text style={[A(417), { left: 28, width: 337, textAlign: 'center', fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, letterSpacing: -0.16, color: '#111' }]}>예상보다 오래 걸렸나요?</Text>
      {([['no', '아니요', 41], ['little', '조금', 149], ['lot', '많이', 257]] as const).map(([key, l, x]) => (
        <Pressable key={key} onPress={() => pick(key)} style={[A(482), { left: x }, PILL(how === key)]}><Text style={{ fontFamily: fonts.medium, fontSize: 16, color: how === key ? colors.mint : '#111' }}>{l}</Text></Pressable>
      ))}
      {how && how !== 'no' ? <>
        <Text style={[A(579), { left: 28, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: '#111' }]}>실제 걸린 시간</Text>
        <Text style={[A(574), { right: 28, fontFamily: fonts.bold, fontSize: 19, lineHeight: 27, letterSpacing: -0.19, color: '#111' }]}>{fmtH(actual)}시간</Text>
        <View style={[A(603), { left: 28 }]}><DoneSlider value={actual} min={est * 0.5} max={est * 2.5} onChange={setActual} /></View>
        <Text style={[A(631), { left: 28, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: '#111', opacity: 0.5 }]}>빨리 끝남</Text>
        <Text style={[A(631), { right: 28, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: '#111', opacity: 0.5 }]}>오래 걸림</Text>
      </> : null}
      <View style={[A(667), { left: 28, width: 337, height: 1, backgroundColor: 'rgba(17,17,17,0.1)' }]} />
      <Text style={[A(680), { left: 28, width: 337, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: '#111' }]}>{tt.replace(/ 준비$/, '')} 기록이 {count}개 쌓였어요.{'\n'}{count >= 3 ? `앞으로 ${tt.replace(/ 준비$/, '')}는 예상 시간 ×${(Math.round(((paceFor(ev.taskType, pace) * (count - 1) + ratio) / count) * 10) / 10).toFixed(1)}으로 계산할게요.` : '3개가 쌓이면 다음 예상 시간에 반영돼요.'}</Text>
      {/* 아무것도 고르지 않았으면 '건너뛰기', 고르면 '저장' */}
      <View style={[A(760), { left: 28, width: 337 }]}><Button label={how ? '저장' : '건너뛰기'} onPress={() => save(!how)} /></View>
    </View>
  );
}

const st = StyleSheet.create({
  badge: { width: 56, height: 33, backgroundColor: '#111', borderRadius: 100, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)' },
  linked: { flexDirection: 'row', alignItems: 'center', height: 115, backgroundColor: colors.blue, borderRadius: 20, paddingHorizontal: 21, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', boxShadow: '0px 2px 6px rgba(0,0,0,0.16)' } as any,
  hr: { height: 1, backgroundColor: 'rgba(17,17,17,0.1)' },
  edit: { alignSelf: 'center', marginTop: 15, width: 152, height: 40, borderRadius: 999, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  big: { width: 96, height: 57, borderRadius: 100, backgroundColor: '#FBFBFB', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
});
