// E 연쇄: 도미노 세우는 중(로딩) → 경고 시트 → 왜 부족한가요 → 대안 → 직접 조정 → 적용 완료
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { DangerStar8, MintClover, SH } from '../components/fig';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Divider, Row, Rows, Screen, Slider, TextLink, TopBar, Pill, useTopInset, Hero } from '../components/ui';
import { DominoArt, Domino, DominoType, dominoFor } from '../components/Domino';
import { colors, fonts, radius, shadow, type } from '../theme';
import { useApp } from '../state/AppState';
import { urlFlag } from '../lib/screen';
import { CalendarScreen } from './Calendar';
import { breakdownFor, fmtH, fromHours, paceFor, toHours } from '../lib/chain';
import { addDays, dateOf, dotDate, shortWhen, timeOf, wdKo, eul } from '../lib/time';

// 키프레임 도미노: 피그마 프레임마다 (가운데 x, 가운데 y, 시계방향 각도)를 그대로 옮겨요
type KF = [number, number, number];
export function KeyDomino({ type, width, k, frames, id, dy = 0 }: { type: DominoType; width: number; k: Animated.Value; frames: KF[]; id: string; dy?: number }) {
  const h = (width * 103.412) / 55.0065; const r = frames.map((_, i) => i);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', width, height: h,
      left: k.interpolate({ inputRange: r, outputRange: frames.map(f => f[0] - width / 2) }),
      top: k.interpolate({ inputRange: r, outputRange: frames.map(f => f[1] - h / 2 + dy) }),
      transform: [{ rotate: k.interpolate({ inputRange: r, outputRange: frames.map(f => `${f[2]}deg`) }) }] } as any}>
      <DominoArt type={type} width={width} id={id} />
    </Animated.View>
  );
}

// ── 도미노를 세워보는 중 (로딩: 반복) — 피그마 '도미노 0~4' → 230:3458 → 298:5090 → '도미노 5'(다시 세움) ──
const CK: { type: DominoType; f: KF[] }[] = [
  { type: 'clover', f: [[87.5, 374.5, 0], [80.5, 374.5, 0], [73.5, 374.5, 0], [66.5, 374.5, 0], [60.5, 374.5, 0], [53.5, 374.5, 0], [47.5, 374.5, 0], [87.5, 374.5, 0]] },
  { type: 'penguin', f: [[159.5, 374, 0], [158.5, 371.5, 18], [155.5, 370.5, 27], [148.5, 371, 36], [142, 370.5, 37], [142, 370, 48], [141.5, 370.5, 44], [159.5, 374, 0]] },
  { type: 'face', f: [[233.5, 374.5, 0], [226.5, 374.5, 0], [224.5, 373, 5], [218, 373, 21], [211.5, 373, 26], [220.5, 373.5, 49], [221.5, 375.5, 52], [233.5, 374.5, 0]] },
  { type: 'star', f: [[306.5, 374.5, 0], [299.5, 374.5, 0], [292.5, 374, 1], [285.5, 374, 1], [278.5, 375.5, 8], [311, 371.5, 46], [322.5, 397.5, 90], [306.5, 374.5, 0]] },
];
export function CheckingScreen() {
  const { reset, pending } = useApp();
  const top = useTopInset(); const dy = top - 59;
  const k = useRef(new Animated.Value(0)).current; const op = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    // 로딩 화면이라 반복해요: 넘어짐 → 잠깐 멈춤 → 사라졌다가 다시 세워짐
    // 피그마 프로토타입 시간 그대로: 0→1 0.32초 · 1→2→3→4 0.1초씩 · →230:3458 0.2초 · →298:5090 0.35초 · 다시 세움(도미노 5) 0.8초 · 0.15초 뒤 반복
    const T = (to: number, d: number, e = Easing.linear) => Animated.timing(k, { toValue: to, duration: d, easing: e, useNativeDriver: false });
    const loop = Animated.loop(Animated.sequence([
      T(1, 320, Easing.in(Easing.quad)), T(2, 100), T(3, 110), T(4, 100), T(5, 200), T(6, 350, Easing.out(Easing.quad)),
      T(7, 800, Easing.inOut(Easing.quad)), Animated.delay(150), T(0, 0),
    ]));
    loop.start();
    const t = setTimeout(() => reset([{ name: 'calendar' }, { name: 'warning' }]), 2300);
    return () => { loop.stop(); clearTimeout(t); };
  }, []);
  const n = pending ? pending.preview.affected.length : 0;
  const from = pending?.event.start; const to = pending?.preview.main?.task.deadline;
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={{ position: 'absolute', left: 28, top: 61 + dy }}><MintClover size={24} /></View>
      <Animated.View style={StyleSheet.absoluteFill} pointerEvents="none">
        {CK.map((d, i) => <KeyDomino key={d.type} type={d.type} width={53} k={k} frames={d.f} id={`ck${i}`} dy={dy} />)}
      </Animated.View>
      <Text style={{ position: 'absolute', left: 0, right: 0, top: 471 + dy, textAlign: 'center', fontFamily: fonts.title, fontSize: 20, lineHeight: 28, color: '#000' }}>도미노를 세워보는 중이에요</Text>
      <Text style={{ position: 'absolute', left: 0, right: 0, top: 519 + dy, textAlign: 'center', fontFamily: fonts.light, fontSize: 15, lineHeight: 21, color: '#000' }}>{from && to ? `${wdKo(from)}요일부터 ${wdKo(to)}요일까지\n일정 ${n}개를 확인하고 있어요` : '일정을 확인하고 있어요'}</Text>
    </View>
  );
}

// ── 연쇄 경고 시트 (달력 위) — 피그마 237:5255 ──
const KIND_WORD: Record<string, string> = { appointment: '약속', class: '수업', assignment: '마감', work: '알바', chore: '할 일', other: '기타' };
const KIND_ART: Record<string, DominoType> = { appointment: 'clover', class: 'penguin', assignment: 'star', work: 'face', chore: 'face', other: 'face' };
// 피그마 자세: 1번 서 있음 · 2번 -10° 기울어짐 · 3번 옆으로 누움 · 4번 서 있음 (넘어지는 건 한 번만)
const POSES = [{ x: 22, rot: 0 }, { x: 98, rot: -10 }, { x: 106, rot: 90 }, { x: 264, rot: 0 }];
// 넘어지는 순서 (한 번만): 약속이 수업을 '톡' 밀어 수업 도미노가 기울고(0.4초) → 마감 도미노가 옆으로 쓰러지고(0.33초) → 수업 도미노는 10°에 기대어 멈춰요.
// 1번(약속)·4번은 그대로 서 있어요. 끝 자세는 피그마 237:5255와 같아요.
function ChainDomino({ type, i, final, k }: { type: DominoType; i: number; final: number; k: Animated.Value }) {
  const rot = i === 1 ? k.interpolate({ inputRange: [0, 1, 2, 3], outputRange: ['0deg', '15deg', '15deg', '10deg'] })
    : final === 90 ? k.interpolate({ inputRange: [0, 1, 2, 2.4, 3], outputRange: ['0deg', '0deg', '90deg', '84deg', '90deg'] })
    : '0deg';
  const lying = final === 90;
  return (
    <Animated.View style={{ position: 'absolute', left: POSES[i].x, bottom: 0, width: 53, height: 99, transformOrigin: lying ? '100% 100%' : '50% 100%', transform: [{ rotate: rot as any }] } as any}>
      <DominoArt type={type} width={53} id={`wc${i}`} />
    </Animated.View>
  );
}
export function WarningScreen() {
  const { pending, navigate, forceAdd, cancelPending, applyOption } = useApp();
  const top = useTopInset();
  const sheetY = useRef(new Animated.Value(700)).current;
  const fall = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(sheetY, { toValue: 0, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    Animated.sequence([
      Animated.delay(650),
      Animated.timing(fall, { toValue: 1, duration: 400, easing: Easing.linear, useNativeDriver: false }),
      Animated.timing(fall, { toValue: 2, duration: 330, easing: Easing.in(Easing.quad), useNativeDriver: false }),
      Animated.timing(fall, { toValue: 3, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: false }),
    ]).start();
  }, []);
  if (!pending) return <CalendarScreen />;
  if (!pending.alt.found || urlFlag('noalt')) return <NoAltScreen />;
  const { event, preview, alt, options } = pending; const main = preview.main!;
  const short = Math.max(0, main.needed - main.remaining);
  const others = preview.affected.filter(a => a.id !== main.task.id && a.id !== event.id);
  const chain = [event, others[0], main.task, others[1]].filter(Boolean).slice(0, 4) as typeof preview.affected;
  const hour = event.start ? Number(timeOf(event.start).slice(0, 2)) : 0;
  const noAlt = !alt.found; const sug = options.find(o => o.id === 'a2');
  const word = (e: typeof event) => (/회의/.test(e.title) ? '회의' : KIND_WORD[e.kind] ?? '기타');
  return (
    <View style={{ flex: 1 }}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none"><CalendarScreen /></View>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.4)' }, Platform.OS === 'web' ? ({ backdropFilter: 'blur(4px)' } as any) : null]} />
      <Animated.View style={[st.sheet, { top: top + 98, transform: [{ translateY: sheetY }] }, { boxShadow: '0px -8px 32px rgba(17,17,17,0.08)' } as any]}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 28, paddingTop: 58, paddingBottom: 230 }} showsVerticalScrollIndicator={false}>
          <MintClover size={24} />
          <Text style={{ fontFamily: fonts.light, fontSize: 15, color: '#000', marginTop: 20 }}>{wdKo(event.start!)}요일 {hour}시 {eul(KIND_WORD[event.kind] ?? event.title)} 추가하면</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 2 }}>
            <Text style={{ fontFamily: fonts.numMedium, fontSize: 89, lineHeight: 105, color: colors.magenta, marginLeft: 5 }}>{fmtH(short)}h</Text>
            <Text style={{ fontFamily: fonts.title, fontSize: 32, color: '#000', marginLeft: 13, marginBottom: 12 }}>부족해요</Text>
          </View>
          {noAlt ? <>
            <Text style={{ fontFamily: fonts.title, fontSize: 22, lineHeight: 30, color: '#000', marginTop: 24 }}>옮길 수 있는 일정으로는{'\n'}채울 수 없어요</Text>
            <Text style={{ fontFamily: fonts.light, fontSize: 14, lineHeight: 20, color: 'rgba(0,0,0,0.6)', marginTop: 8 }}>남은 일정이 모두 '꼭' 일정이거나 수업 · 알바처럼 고정돼 있어요</Text>
            {sug ? <View style={[st.sugCard, { boxShadow: SH.chip } as any]}>
              <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.blue }}>● 다음 주 같은 시간은 괜찮아요</Text>
              <Text style={{ fontFamily: fonts.medium, fontSize: 16, color: '#000', marginTop: 6 }}>{wdKo(sug.moveNewTo!)}요일 {dotDate(sug.moveNewTo!)}로 옮겨 볼까요?</Text>
            </View> : null}
          </> : (
            <View style={{ marginTop: 47 }}>
              <View style={{ height: 107 }}>
                {chain.map((e, i) => <ChainDomino key={e.id} type={i === 2 ? 'star' : KIND_ART[e.kind] ?? 'face'} i={i} k={fall} final={i === 1 ? -10 : i === 2 ? 90 : 0} />)}
              </View>
              <View style={{ height: 1, backgroundColor: '#000', marginTop: 0 }} />
              <View style={{ height: 17, marginTop: 16 }}>
                {chain.map((e, i) => <Text key={e.id} style={{ position: 'absolute', left: [28, 109, 190, 271][i], width: 40, textAlign: 'center', fontFamily: fonts.light, fontSize: 14, color: '#000' }}>{word(e)}</Text>)}
              </View>
            </View>
          )}
          <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: 'rgba(0,0,0,0.8)', textAlign: 'center', marginTop: 31 }}>{main.task.title} · {wdKo(main.task.deadline!)} {timeOf(main.task.deadline!)} 마감까지</Text>
          <TextLink label="왜 부족한가요?" onPress={() => navigate({ name: 'reason' })} style={{ marginTop: 9 }} />
        </ScrollView>
      </Animated.View>
      {/* 아래 민트 판 + 가운데 검정 원 (피그마 Subtract + Ellipse 71) */}
      <Animated.View style={{ position: 'absolute', left: 28, right: 28, bottom: -84, height: 178, transform: [{ translateY: sheetY }] }}>
        <Svg width={337} height={178} viewBox="0 0 337 178" style={{ position: 'absolute', left: 0, top: 0 }}>
          <Path d="M24 0 H135.5 A33 33 0 0 0 201.5 0 H313 A24 24 0 0 1 337 24 V178 H0 V24 A24 24 0 0 1 24 0 Z" fill="#0BD4C0" stroke="rgba(17,17,17,0.07)" strokeWidth={1} />
        </Svg>
        <Pressable onPress={forceAdd} style={{ position: 'absolute', left: 22, top: 8, width: 107, height: 43, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: '#000' }}>그래도 추가</Text></Pressable>
        <Pressable onPress={cancelPending} style={{ position: 'absolute', right: 22, top: 8, width: 107, height: 43, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: '#000' }}>취소</Text></Pressable>
      </Animated.View>
      <Animated.View style={{ position: 'absolute', left: 171, bottom: 852 - 786 - 0, transform: [{ translateY: sheetY }] }}>
        <Pressable onPress={() => (noAlt && sug ? applyOption(sug) : navigate({ name: 'alternatives' }))} accessibilityLabel="대안" style={[st.altCircle, { boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 2px 6px rgba(0,0,0,0.16)' } as any]}>
          <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.mint }}>{noAlt && sug ? '옮기기' : '대안'}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

// ── 옮길 수 있는 일정이 없을 때 (394:6058) — 펭귄이 '톡' 밀고, 별 도미노가 넘어가요 (한 번만) ──
const NA_PENGUIN: KF[] = [[145, 183, 0], [132, 176, 15], [138.5, 175, 35], [138, 178, 44], [137.5, 181.5, 60]];
const NA_STAR: KF[] = [[249, 185, 0], [218, 185, 0], [232.5, 176.5, 30], [255.5, 187.5, 60], [271, 215, 90]];
function NoAltScreen() {
  const { pending, forceAdd, cancelPending, applyOption } = useApp();
  const top = useTopInset(); const dy = top - 59;
  const k = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      // 프로토타입: 톡 0.43초 → 넘어가는 중1 0.31초 → 넘어가는 중2 0.19초 → 쓰러짐 0.14초 (모두 일정한 속도)
      Animated.delay(450),
      Animated.timing(k, { toValue: 1, duration: 430, easing: Easing.linear, useNativeDriver: false }),
      Animated.timing(k, { toValue: 2, duration: 310, easing: Easing.linear, useNativeDriver: false }),
      Animated.timing(k, { toValue: 3, duration: 190, easing: Easing.linear, useNativeDriver: false }),
      Animated.timing(k, { toValue: 4, duration: 140, easing: Easing.linear, useNativeDriver: false }),
    ]).start();
  }, []);
  if (!pending) return null;
  const { event, preview, options } = pending; const main = preview.main!;
  const short = Math.max(0, main.needed - main.remaining);
  const sug = options.find(o => o.id === 'a2');
  const A = (y: number) => ({ position: 'absolute' as const, top: y + dy });
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={[A(59), { left: 0, right: 0, paddingHorizontal: 28 }]}><TopBar onBack={cancelPending} /></View>
      <KeyDomino type="penguin" width={70} k={k} frames={NA_PENGUIN} id="na0" dy={dy} />
      <KeyDomino type="star" width={68} k={k} frames={NA_STAR} id="na1" dy={dy} />
      {/* 숫자가 길어지면(6.5h) '부족해요'가 옆으로 밀려요 — 간격 8, 아래 기준선 맞춤 */}
      <View style={[A(287), { left: 34, flexDirection: 'row', alignItems: 'flex-end' }]}>
        <Text style={{ fontFamily: fonts.numMedium, fontSize: 65, lineHeight: 77, color: colors.magenta }}>{fmtH(short)}h</Text>
        <Text style={{ fontFamily: fonts.titleRegular, fontSize: 23, lineHeight: 27, color: '#000', marginLeft: 8, marginBottom: 7 }}>부족해요</Text>
      </View>
      <Text style={[A(383), { left: 34, fontFamily: fonts.title, fontSize: 30, lineHeight: 36, color: '#000' }]}>옮길 수 있는 일정으로{'\n'}부족해요</Text>
      <Text style={[A(470), { left: 38, fontFamily: fonts.light, fontSize: 14, lineHeight: 17, color: '#000' }]}>남은 일정이 모두 ‘꼭’ 일정이거나{'\n'}수업 · 알바처럼 고정된 일정이에요</Text>
      {sug?.moveNewTo && event.start && event.end ? <>
        <View style={[A(551), { left: 28, width: 337, minHeight: 132, borderRadius: 25, backgroundColor: '#F6F8F8', borderWidth: 1.5, borderColor: colors.blue, paddingLeft: 22.5, paddingTop: 17, paddingBottom: 20, boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(49,87,255,0.04), 0px 2px 6px rgba(49,87,255,0.18)' } as any]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}><DangerStar8 size={15} color={colors.blue} /><Text style={{ fontFamily: fonts.medium, fontSize: 14, lineHeight: 17, color: colors.blue, marginLeft: 6 }}>다음 주 같은 시간은 괜찮아요</Text></View>
          <Text style={{ fontFamily: fonts.numMedium, fontSize: 20, lineHeight: 24, color: '#111', marginTop: 21, maxWidth: 270 }}>{KIND_WORD[event.kind] ?? '일정'} 날짜를 바꿔보는 건 어때요?</Text>
          <Text style={{ fontFamily: fonts.light, fontSize: 14, lineHeight: 17, color: '#111', marginTop: 14 }}>{wdKo(sug.moveNewTo)} {dotDate(sug.moveNewTo)} {timeOf(event.start)} - {timeOf(event.end)}</Text>
        </View>
        <View style={[A(730), { left: 28, width: 337 }]}><Button label={`${wdKo(sug.moveNewTo)}요일 ${dotDate(sug.moveNewTo)}로 옮기기`} onPress={() => applyOption(sug)} /></View>
      </> : null}
      <Pressable onPress={forceAdd} hitSlop={10} style={[A(799), { left: 72 }]}><Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 17, color: colors.magenta, textDecorationLine: 'underline' }}>그래도 추가</Text></Pressable>
      <Pressable onPress={cancelPending} hitSlop={10} style={[A(799), { left: 281 }]}><Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 17, color: '#000', textDecorationLine: 'underline' }}>취소</Text></Pressable>
    </View>
  );
}

// 공통 글자 (피그마 값)
const T = {
  light14: { fontFamily: fonts.light, fontSize: 14, lineHeight: 17, color: '#000' },
  reg15: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 19, color: '#000' },
  med15: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 19, color: '#111' },
  p20: { fontFamily: fonts.numMedium, fontSize: 20, lineHeight: 24, color: '#111' },
  big70: { fontFamily: fonts.numMedium, fontSize: 70, lineHeight: 82, color: '#111' },
};
const CARD = { boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 2px 6px rgba(0,0,0,0.16)' } as any;
const Hair = () => <View style={{ height: 0.5, backgroundColor: 'rgba(0,0,0,0.3)', marginHorizontal: 10 }} />;

// ── 왜 부족한가요? (230:4435) ──
export function ReasonScreen() {
  const { pending, navigate, settings, pace } = useApp();
  if (!pending) return null;
  const m = pending.preview.main!; const b = m.breakdown;
  const days = Math.max(1, Math.round(b.sleep / (settings.sleepThisWeek ?? settings.sleepHours)));
  const ev = pending.event;
  const rows: [string, number][] = [
    [`잠 (${settings.sleepThisWeek ?? settings.sleepHours}시간 × ${days}일)`, b.sleep], ['밥 · 이동 · 휴식', b.buffer], ['수업', b.classes], ['알바', b.work],
    [`새 ${KIND_WORD[ev.kind] ?? '일정'} (${wdKo(ev.start!)} ${Number(timeOf(ev.start!).slice(0, 2))}-${Number(timeOf(ev.end!).slice(0, 2))}시)`, b.appointments], ['다른 과제 · 사소한 일', b.otherTasks + b.chores],
  ];
  return (
    <Screen scroll footer={<Button label="대안 보기" onPress={() => navigate({ name: 'alternatives' })} />}>
      <TopBar />
      <View style={{ paddingLeft: 6 }}>
        <Hero label="WHY" title="왜 부족한가요?" style={{ marginBottom: 0 }} />
        <Text style={[T.light14, { marginTop: 15, marginLeft: -2 }]}>{m.task.title} · {wdKo(m.task.deadline!)} {timeOf(m.task.deadline!)} 마감</Text>
      </View>
      <View style={[st.totalPill, { boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 2px 6px rgba(17,17,17,0.18)' } as any]}>
        <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: '#fff', flex: 1 }}>마감까지 남은 시간</Text>
        <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: '#fff' }}>{fmtH(b.total)}h</Text>
      </View>
      <View style={[st.reasonCard, CARD]}>
        {rows.filter(r => r[1] > 0).map(([l, v], i) => (
          <View key={l}>
            {i ? <Hair /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: 27 }}>
              <Text style={[T.reg15, { flex: 1 }]}>{l}</Text>
              <Text style={T.med15}>-{fmtH(v)}h</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 33 }}>
        <View style={{ width: 177 }}><Text style={[T.big70, { color: colors.magenta }]}>{fmtH(m.remaining)}h</Text><Text style={[T.light14, { marginLeft: 2 }]}>쓸 수 있는 시간</Text></View>
        <View><Text style={T.big70}>{fmtH(m.needed)}h</Text><Text style={T.light14}>필요한 시간</Text></View>
      </View>
    </Screen>
  );
}

// ── 대안 (237:4631) ──
export function AlternativesScreen() {
  const { pending, applyOption, navigate } = useApp();
  const [sel, setSel] = useState(0);
  if (!pending) return null;
  const opts = pending.options; const best = opts[sel]; const m = pending.preview.main!;
  const gain = fmtH(pending.preview.main ? Math.max(0, m.needed - m.remaining) : 0);
  return (
    <Screen scroll footer={<><Button label={sel === 0 ? '추천안 적용하기' : '이 대안 적용하기'} onPress={() => best && applyOption(best)} /><TextLink label="직접 조정할게요" onPress={() => navigate({ name: 'adjust' })} style={{ marginTop: -2 }} /></>}>
      <TopBar />
      <View style={{ paddingLeft: 6 }}>
        <Hero label="ALTERNATIVES" title={`이렇게 옮기면\n${gain}시간을 되찾아요`} style={{ marginBottom: 0, marginLeft: -2 }} />
        <Text style={[T.light14, { marginTop: 15 }]}>가벼운 일정부터 옮겨봤어요</Text>
      </View>
      <View style={{ gap: 15, marginTop: 51 }}>
        {opts.map((o, i) => {
          const on = i === sel; const fg = on ? '#fff' : '#111';
          return (
            <Pressable key={o.id} onPress={() => setSel(i)} style={[st.altCard, CARD, { backgroundColor: on ? colors.blue : '#FBFBFB' }]}>
              {/* 피그마 237:4631: 머리줄은 위(16), 제목·설명은 아래(25)에 붙어요 — 글이 길면 카드가 아래로 늘어나요 */}
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {i === 0 && o.recommended ? <DangerStar8 size={15} color={colors.mint} /> : <View style={{ width: 11, height: 11, borderRadius: 5.5, backgroundColor: on ? colors.mint : colors.blue, marginLeft: 2 }} />}
                <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: on ? colors.mint : '#111', marginLeft: 5 }}>{i === 0 && o.recommended ? '추천' : `대안 ${i + 1}`}</Text>
                <Text style={{ marginLeft: 'auto', fontFamily: fonts.medium, fontSize: 18, color: on ? colors.mint : '#000' }}>+{fmtH(o.gain)}h</Text>
              </View>
              <View style={{ marginTop: 24 }}>
                <Text style={[T.p20, { color: fg }, Platform.OS === 'web' ? ({ wordBreak: 'keep-all' } as any) : null]}>{o.title}</Text>
                <Text style={[T.light14, { color: fg, marginTop: 14 }]}>{o.desc || `${m.task.title} 작업 시간 확보`}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

// ── 직접 조정하기 (237:4904) ──
export function AdjustScreen() {
  const { pending, settings, now, pace, events: all, applyCustom, navigate, updateEvent } = useApp();
  const events = pending?.replaced ? all.filter(e => e.id !== pending.replaced) : all;
  const [impTab, setImpTab] = useState<'flexible' | 'must'>('flexible');
  const ev = pending?.event;
  const m0 = pending?.preview.main;
  const [len, setLen] = useState(ev?.start && ev.end ? toHours(ev.end) - toHours(ev.start) : 2);
  const [day, setDay] = useState(ev?.start ? dateOf(ev.start) : '');
  const [moved, setMoved] = useState<Record<string, boolean>>({});
  // 과제에 필요한 시간도 직접 바꿀 수 있어요 (적용하면 과제 예상 시간에 반영)
  const [need, setNeed] = useState(m0?.needed ?? 0);
  if (!pending || !ev?.start || !m0) return null;
  const m = m0;
  const changed = { ...ev, start: `${day}T${timeOf(ev.start)}`, end: fromHours(toHours(`${day}T${timeOf(ev.start)}`) + len) };
  // 마감 전 옮길 수 있는 일정 (꼭이 아닌 것)
  const before = events.filter(e => e.start && e.kind !== 'assignment' && e.kind !== 'class' && e.id !== ev.id && e.start >= now && e.start < m.task.deadline!);
  const movable = before.filter(e => e.importance === impTab).slice(0, 4);
  const after = events.map(e => (moved[e.id] && e.start ? { ...e, start: fromHours(toHours(e.start) + 24 * 3), end: e.end ? fromHours(toHours(e.end) + 24 * 3) : e.end } : e));
  const rem = breakdownFor(m.task, [...after, changed], settings, now, pace).remaining;
  const short = need - rem;
  const apply = () => {
    if (Math.abs(need - m.needed) > 0.01 && m.task.estimate) updateEvent({ ...m.task, estimate: Math.max(0.5, Math.round(m.task.estimate * (need / m.needed) * 2) / 2) });
    applyCustom(len, day);
  };
  const needMax = Math.max(m.needed * 2.15, 1);
  return (
    <Screen scroll footer={<><Button label={short > 0.05 ? '부족해도 이대로 추가' : '이대로 추가'} onPress={apply} /><TextLink label="대안 다시보기" onPress={() => navigate({ name: 'alternatives' })} style={{ marginTop: -2 }} /></>}>
      {/* 237:4904 직접 조정하기 — 왼쪽 정렬선: 머리글·슬라이더·목록 모두 x38 (카드 안 글자는 x52) */}
      <TopBar />
      <View style={{ paddingLeft: 10 }}>
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 17, letterSpacing: 1.12, color: '#000' }}>ADJUST</Text>
        <Text style={{ fontFamily: fonts.title, fontSize: 35, lineHeight: 42, color: '#000', marginTop: 6, marginLeft: -4 }}>직접 조정하기</Text>
        <Text style={[T.light14, { marginTop: 15 }]}>바꾸는 즉시 다시 계산해요</Text>
        {/* 중요도 탭 (요청으로 추가): 마감 전 일정을 '옮길 수 있음 / 꼭'으로 나눠 봐요 */}
        <View style={{ flexDirection: 'row', gap: 9, marginTop: 16 }}>
          {([['flexible', '옮길 수 있음'], ['must', '꼭']] as const).map(([k, l]) => <Pill key={k} label={`${l} ${before.filter(e => e.importance === k).length}`} selected={impTab === k} onPress={() => setImpTab(k)} />)}
        </View>
      </View>
      <View style={{ marginTop: 22, height: 100, borderRadius: 25, paddingLeft: 23, paddingTop: 22, backgroundColor: short > 0.05 ? colors.magenta : colors.blue, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 2px 6px rgba(17,17,17,0.18)' } as any}>
        <Text style={[T.p20, { color: '#fff' }]}>{short > 0.05 ? `${fmtH(short)}시간 부족해요` : '이제 괜찮아요'}</Text>
        <Text style={[T.light14, { color: '#fff', marginTop: 14 }]}>{m.task.title} 마감까지 쓸 수 있는 {fmtH(rem)}시간</Text>
      </View>
      <View style={{ paddingLeft: 10, paddingRight: 9 }}>
        <View style={{ marginTop: 32, flexDirection: 'row', alignItems: 'center' }}><Text style={[T.light14, { flex: 1 }]}>새 {KIND_WORD[ev.kind] ?? '일정'} 길이</Text><Text style={{ fontFamily: fonts.medium, fontSize: 15, lineHeight: 19, color: '#000' }}>{fmtH(len)}시간 · {timeOf(changed.start)} - {timeOf(changed.end)}</Text></View>
        <View style={{ marginTop: 10 }}><Slider value={len} min={0.5} max={Math.max(len, 6)} onChange={setLen} /></View>
        <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center' }}><Text style={[T.light14, { flex: 1 }]}>{m.task.title} 필요한 시간</Text><Text style={{ fontFamily: fonts.medium, fontSize: 15, lineHeight: 19, color: '#000' }}>{fmtH(need)}시간</Text></View>
        <View style={{ marginTop: 10 }}><Slider value={need} min={0.5} max={needMax} onChange={v => setNeed(Math.round(v * 2) / 2)} /></View>
        <Text style={{ fontFamily: fonts.title, fontSize: 13, lineHeight: 16, color: '#000', marginTop: 44, marginLeft: -2 }}>{impTab === 'flexible' ? '마감 전 일정 옮기기' : "마감 전 '꼭' 일정"}</Text>
        {!movable.length ? <Text style={[T.light14, { marginTop: 14, color: 'rgba(0,0,0,0.5)' }]}>{impTab === 'flexible' ? '옮길 수 있는 일정이 없어요' : "'꼭' 일정이 없어요"}</Text> : null}
        <View style={{ marginTop: 0 }}>
          {movable.map(e => {
            const on = !!moved[e.id];
            return (
              <View key={e.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 12, paddingBottom: 15 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 15, lineHeight: 19, color: on ? 'rgba(0,0,0,0.5)' : '#000', textDecorationLine: on ? 'line-through' : 'none' }}>{e.title}</Text>
                    <Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 17, color: '#000', marginTop: 7 }}>{on ? `> ${Number(addDays(dateOf(e.start!), 3).slice(5, 7))}월 ${Number(addDays(dateOf(e.start!), 3).slice(8, 10))}일 (${wdKo(addDays(dateOf(e.start!), 3))}) ${timeOf(e.start!)}로 옮겨요` : `${Number(e.start!.slice(5, 7))}월 ${Number(e.start!.slice(8, 10))}일 (${wdKo(e.start!)}) ${timeOf(e.start!)}-${timeOf(e.end!)} · ${KIND_WORD[e.kind] ?? '기타'}`}</Text>
                  </View>
                  {impTab === 'flexible'
                    ? <Pressable onPress={() => setMoved({ ...moved, [e.id]: !on })} style={[st.adjPill, on ? ({ backgroundColor: '#111', borderColor: 'rgba(168,255,246,0.1)', boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any) : ({ boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any)]}><Text style={{ fontFamily: fonts.medium, fontSize: 14, color: on ? colors.mint : '#000' }}>{on ? '옮김' : '마감 뒤로'}</Text></Pressable>
                    : <Pressable onPress={() => updateEvent({ ...e, importance: 'flexible' })} style={[st.adjPill, { boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any]}><Text style={{ fontFamily: fonts.medium, fontSize: 14, color: '#000' }}>옮길 수 있게</Text></Pressable>}
                </View>
                <View style={{ height: 0.5, backgroundColor: 'rgba(0,0,0,0.3)' }} />
              </View>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}

// ── 적용 완료 (237:4734) — 도미노가 한 번 일어서요 ──
// '이제 괜찮아요' 옆 분홍 얼굴: 24px 톡 튀어 올랐다가(0.32초) 통통 내려앉아요(1.4초 스프링) — 237:4734 → 298:4702 → 350:517
function Bouncy() {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(450),
      Animated.timing(y, { toValue: -24, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      Animated.spring(y, { toValue: 0, friction: 3.2, tension: 70, useNativeDriver: false }),
    ]).start();
  }, []);
  return (
    <Animated.View style={{ marginLeft: 8, width: 37, height: 37, borderRadius: 18.5, backgroundColor: colors.magenta, transform: [{ translateY: y }], boxShadow: 'inset -3px 5px 8px rgba(255,255,255,0.45), 0px 4px 14px rgba(0,0,0,0.11)' } as any}>
      <View style={{ position: 'absolute', left: 10, top: 13, width: 2, height: 6, borderRadius: 1, backgroundColor: '#fff' }} /><View style={{ position: 'absolute', left: 23, top: 13, width: 2, height: 6, borderRadius: 1, backgroundColor: '#fff' }} />
    </Animated.View>
  );
}

export function AppliedScreen() {
  const { applied, reset, undoApplied, settings } = useApp();
  if (!applied) return null;
  const { option, task, before, after } = applied;
  const ok = after >= applied.needed;
  const types: DominoType[] = ['star', 'face', 'penguin', 'clover'];
  const rows: [string, string, string, string?][] = [
    ...option.moves.map(mv => [`${wdKo(mv.from)} > ${wdKo(mv.to)}`, mv.event.title, '이동'] as [string, string, string]),
    ...(option.sleepCut ? [[wdKo(task.deadline!), `수면 ${(settings.sleepThisWeek ?? settings.sleepHours) + option.sleepCut}h > ${settings.sleepThisWeek ?? settings.sleepHours}h`, `-${option.sleepCut}h`] as [string, string, string]] : []),
    ...(option.moveNewTo ? [[`${wdKo(option.moveNewTo)} ${dotDate(option.moveNewTo)}`, applied.added.title, '날짜 변경'] as [string, string, string]] : []),
    [`${wdKo(applied.added.start ?? task.deadline!)}-${wdKo(task.deadline!)}`, `${task.title.split(' ').slice(-1)[0]} 작업 시간`, `${fmtH(before)}h > ${fmtH(after)}h`, colors.blue],
  ];
  return (
    <Screen scroll footer={<><Button label="오늘로 돌아가기" onPress={() => reset({ name: 'today' })} /><TextLink label="되돌리기" onPress={undoApplied} style={{ marginTop: -2 }} /></>}>
      <TopBar showBack={false} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 31, paddingHorizontal: 15 }}>
        {types.map((d, i) => <DominoArt key={d} type={d} width={67} id={`ap${i}`} />)}
      </View>
      <View style={{ paddingLeft: 10, marginTop: 83 }}>
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, letterSpacing: 1.1, color: '#000' }}>APPLIED</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, marginLeft: -4 }}>
          <Text style={{ fontFamily: fonts.title, fontSize: 35, lineHeight: 44, color: '#000' }}>{ok ? '이제 괜찮아요' : '조금 나아졌어요'}</Text>
          <Bouncy />
        </View>
        <Text style={[T.light14, { marginTop: 15 }]}>{wdKo(task.deadline!)}요일 마감까지 {task.title.split(' ').slice(-1)[0]} 작업 시간을{'\n'}충분히 확보했어요</Text>
        <View style={{ marginTop: 44 }}>
          {rows.map(([a, b, c, col], i) => (
            <View key={i}>
              {i ? <View style={{ height: 0.5, backgroundColor: 'rgba(0,0,0,0.3)' }} /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', height: 61 }}>
                <Text style={{ width: 77, fontFamily: fonts.regular, fontSize: 14, letterSpacing: 1.1, color: '#000' }}>{a}</Text>
                <Text style={{ flex: 1, fontFamily: fonts.medium, fontSize: 15, letterSpacing: 1.2, color: '#000' }}>{b}</Text>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 14, letterSpacing: 1.1, color: col ?? '#000' }}>{c}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  adjPill: { height: 29, paddingHorizontal: 10, borderRadius: 14.5, backgroundColor: '#FBFBFB', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', alignItems: 'center', justifyContent: 'center', marginRight: 3 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.white, borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  sugCard: { marginTop: 18, borderRadius: 20, backgroundColor: '#FBFBFB', padding: 18, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  altCircle: { width: 51, height: 51, borderRadius: 25.5, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)' },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#D6D4CD', marginTop: 10, marginBottom: 16 },
  chainBox: { marginTop: 8, marginBottom: 8 },
  chainRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 120, paddingBottom: 2 },
  ground: { height: 1, backgroundColor: colors.black },
  whyPill: { alignSelf: 'center', backgroundColor: '#EFEFEC', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 9, marginVertical: 14 },
  totalPill: { flexDirection: 'row', alignItems: 'center', height: 45, marginTop: 32, backgroundColor: colors.magenta, borderRadius: 25, paddingHorizontal: 27, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  reasonCard: { marginTop: 5, borderRadius: 25, backgroundColor: '#FBFBFB', paddingVertical: 20, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  // 글이 길어지면 카드가 아래로 늘어나요 (최소 높이 = 피그마 183, 아래 여백 유지)
  altCard: { minHeight: 183, justifyContent: 'space-between', borderRadius: 25, paddingLeft: 24, paddingRight: 26, paddingTop: 16, paddingBottom: 25, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  altTag: { borderRadius: 999, backgroundColor: '#EFEFEC', paddingHorizontal: 8, paddingVertical: 3 },
  adjCard: { marginTop: 51, minHeight: 100, paddingBottom: 22, backgroundColor: colors.magenta, borderRadius: 25, paddingHorizontal: 24, paddingTop: 22, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  chgRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
});
