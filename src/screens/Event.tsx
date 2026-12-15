// F 일정 상세 · 완료 기록
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Divider, Pill, Row, Screen, Sheet, Slider, TextLink, TopBar } from '../components/ui';
import { MintClover, SH, TightStar4 } from '../components/fig';
import { DangerStar, TightStar } from '../components/icons';
import { DominoArt, DominoType } from '../components/Domino';
import { colors, fonts, shadow, type } from '../theme';
import { useApp } from '../state/AppState';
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
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 43, marginBottom: 40 }}>
        <Text style={{ fontFamily: fonts.title, fontSize: 28, lineHeight: 38, color: '#111', flex: 1, marginLeft: 4 }}>{ev.title}</Text>
        <Pressable onPress={() => setConfirm(true)} style={[st.badge, { boxShadow: SH.chipOn } as any]}><Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.mint }}>삭제</Text></Pressable>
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
      <Pressable onPress={() => navigate({ name: 'add', date: dateOf(ev.start ?? ev.deadline ?? ev.date!) })} style={[st.edit, { boxShadow: SH.chip } as any]}><Text style={{ fontFamily: fonts.bold, fontSize: 15, color: '#111' }}>수정하기</Text></Pressable>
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
        <Text style={{ fontFamily: fonts.titleRegular, fontSize: 28, lineHeight: 38, letterSpacing: -0.84, color: '#111', marginTop: 24, marginLeft: 4 }}>이 일정을 삭제할까요?</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, letterSpacing: -0.16, color: '#111', marginTop: 12, marginBottom: 32 }}>{ev.kind === 'assignment' ? `${ev.title.split(' ').slice(-1)[0]} 작업 시간도 같이 지워져요.` : '삭제하면 남은 시간을 다시 계산해요.'}</Text>
        <Pressable onPress={() => { setConfirm(false); deleteEvent(id); back(); showToast({ message: '삭제했어요' }); }} style={{ height: 55, borderRadius: 27.5, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)', boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any}><Text style={{ fontFamily: fonts.title, fontSize: 15, color: colors.mint }}>삭제</Text></Pressable>
        <Pressable onPress={() => setConfirm(false)} style={{ marginTop: 7, marginHorizontal: 0.5, height: 56, borderRadius: 999, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', boxShadow: '0px 6px 16px rgba(5,26,23,0.08), 0px 1px 2px rgba(0,0,0,0.04)' } as any}><Text style={{ fontFamily: fonts.title, fontSize: 15, color: '#111' }}>취소</Text></Pressable>
      </Sheet>
    </View>
  );
}

// 완료 기록 도미노 (R-16 · 흔들림 1~6 키프레임: 2번째는 흔들리고 4번째는 통 튀어요 — 한 번만)
function DoneDominoes() {
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(p, { toValue: 5, duration: 1100, delay: 300, easing: Easing.linear, useNativeDriver: false }).start(); }, []);
  const K = [0, 1, 2, 3, 4, 5];
  const d2x = p.interpolate({ inputRange: K, outputRange: [161, 167, 158, 157, 155, 156].map(v => v - 157) });
  const d2r = p.interpolate({ inputRange: K, outputRange: [15, 15, 30, 12, 15, 15].map(v => `${-v}deg`) });
  const d4y = p.interpolate({ inputRange: K, outputRange: [315, 289, 315, 305, 315, 315].map(v => v - 315) });
  const d3x = p.interpolate({ inputRange: K, outputRange: [230, 234, 229, 230, 230, 230].map(v => v - 230) });
  // 피그마 가운데 좌표 (프레임 기준) → 화면 안쪽 좌표 (왼쪽 여백 28)
  const at = (cx: number, cy: number, w: number, h: number) => ({ position: 'absolute' as const, left: cx - 28 - w / 2, top: cy - 245 - h / 2, width: w, height: h });
  return (
    <View style={{ height: 150, marginTop: 22 }}>
      <View style={[at(82, 318, 56, 106), { transform: [{ rotate: '-90deg' }] }]}><DominoArt type="star" width={56} id="dn0" /></View>
      <Animated.View style={[at(157, 317, 56, 106), { transform: [{ translateX: d2x }, { rotate: d2r }] }]}><DominoArt type="face" width={56} id="dn1" /></Animated.View>
      <Animated.View style={[at(230, 316, 56, 106), { transform: [{ translateX: d3x }] }]}><DominoArt type="penguin" width={56} id="dn2" /></Animated.View>
      <Animated.View style={[at(302, 315, 56, 106), { transform: [{ translateY: d4y }, { rotate: '15deg' }] }]}><DominoArt type="clover" width={56} id="dn3" /></Animated.View>
    </View>
  );
}

export function DoneScreen({ id }: { id: string }) {
  const { events, pace, completeTask, reset, showToast } = useApp();
  const ev = events.find(e => e.id === id);
  const [how, setHow] = useState<'no' | 'little' | 'lot'>('little');
  const [actual, setActual] = useState((ev?.estimate ?? 4) * 1.25);
  if (!ev) return null;
  const est = ev.estimate ?? 4;
  const count = pace.filter(p => p.taskType === ev.taskType).length + 1;
  const pick = (h: typeof how) => { setHow(h); setActual(h === 'no' ? est : h === 'little' ? est * 1.25 : est * 1.8); };
  const ratio = (how === 'no' ? est : actual) / est;
  const save = (skip?: boolean) => { completeTask(id, skip ? undefined : how === 'no' ? est : actual); reset({ name: 'calendar' }); showToast({ message: `${ev.title} 완료! 내 속도에 반영했어요` }); };
  const types: DominoType[] = ['star', 'face', 'penguin', 'clover'];
  return (
    <Screen scroll footer={<Button label="저장" onPress={() => save()} />}>
      <TopBar />
      <Text style={{ fontFamily: fonts.title, fontSize: 35, lineHeight: 47, color: '#111', marginTop: 20 }}>{ev.title}{'\n'}완료했어요</Text>
      <DoneDominoes />
      <Text style={{ fontFamily: fonts.regular, fontSize: 16, color: '#111', textAlign: 'center', marginTop: 34 }}>예상보다 오래 걸렸나요?</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 40, marginBottom: 36 }}>
        {([['no', '아니요'], ['little', '조금'], ['lot', '많이']] as const).map(([k, l]) => <Pressable key={k} onPress={() => pick(k)} style={[st.big, how === k ? ({ backgroundColor: '#111', borderColor: 'rgba(168,255,246,0.1)', boxShadow: SH.chipOn } as any) : ({ boxShadow: SH.chip } as any)]}><Text style={{ fontFamily: fonts.medium, fontSize: 16, color: how === k ? colors.mint : '#111' }}>{l}</Text></Pressable>)}
      </View>
      {how !== 'no' ? <View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}><Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 14, color: '#111' }}>실제 걸린 시간</Text><Text style={{ fontFamily: fonts.bold, fontSize: 19, color: '#111' }}>{fmtH(actual)}시간</Text></View>
        <Slider value={actual} min={est * 0.5} max={est * 3} onChange={setActual} />
        <View style={{ flexDirection: 'row' }}><Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 14, color: '#111' }}>빨리 끝남</Text><Text style={{ fontFamily: fonts.regular, fontSize: 14, color: '#111' }}>오래 걸림</Text></View>
      </View> : null}
      <View style={{ height: 1, backgroundColor: 'rgba(17,17,17,0.1)', marginTop: 16 }} /><Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: '#111', marginTop: 12 }}>{ev.taskType ?? '과제'} 기록이 {count}개 쌓였어요.{'\n'}{count >= 3 ? `앞으로 ${ev.taskType}는 예상 시간 ×${(Math.round(((paceFor(ev.taskType, pace) * (count - 1) + ratio) / count) * 10) / 10).toFixed(1)}로 계산할게요.` : '3개가 쌓이면 다음 예상 시간에 반영돼요.'}</Text>
      <TextLink label="건너뛰기" onPress={() => save(true)} style={{ marginTop: 18 }} />
    </Screen>
  );
}

const st = StyleSheet.create({
  badge: { width: 56, height: 33, backgroundColor: '#111', borderRadius: 100, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)' },
  linked: { flexDirection: 'row', alignItems: 'center', height: 115, backgroundColor: colors.blue, borderRadius: 20, paddingHorizontal: 21, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', boxShadow: '0px 2px 6px rgba(0,0,0,0.16)' } as any,
  hr: { height: 1, backgroundColor: 'rgba(17,17,17,0.1)' },
  edit: { alignSelf: 'center', marginTop: 15, width: 152, height: 40, borderRadius: 999, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  big: { width: 96, height: 57, borderRadius: 100, backgroundColor: '#FBFBFB', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
});
