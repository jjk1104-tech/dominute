// C 달력 — 피그마 06 페이지 프레임 값 그대로
//  · 달력1 (219:318 / 238:8185 위험) · 날짜 누르면 하루 시트 (321:784)
//  · 보기 다이얼 (321:1056) + 첫 안내 말풍선 (298:4292)
//  · 주간 (432:45) · 1년 (238:6782) · 오늘 (238:8475) · 빈 날 (238:8871) · 하루 (229:1550 / 229:1793)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { BottomTab } from '../components/BottomTab';
import { CloverPlus, DangerStar8, EmptyMid, EmptySide, figShadow, GlowDot, GrayOrb, KindBar, MintClover, SelectedOrb, TightStar4, ViewOrb } from '../components/fig';
import { colors, fonts } from '../theme';
import { CalMode, useApp } from '../state/AppState';
import type { Risk, ScheduleEvent } from '../data/types';
import { addDays, daysInMonth, dateOf, dotDate, firstWeekday, info, MONTH_EN, pad, timeOf, WD, ymd } from '../lib/time';
import { fmtH, riskByDate, toHours } from '../lib/chain';
import { Pill, Screen, TopBar, usePinTop } from '../components/ui';
import { urlFlag } from '../lib/screen';

const F = {
  suitL: fonts.light, suit: fonts.regular, suitM: fonts.medium, suitSB: fonts.semibold, suitB: fonts.bold,
  pL: fonts.numLight, p: fonts.num, pM: fonts.numMedium, pSB: fonts.numSemibold,
  dreamL: fonts.titleLight, dreamM: fonts.title, interL: fonts.interLight, inter: fonts.interRegular, interM: fonts.inter,
};

// 피그마 프레임은 상태 표시줄 59px을 포함해요. 실제 폰은 그만큼 안전 영역을 쓰고, 웹 데모는 59px을 비워 둬요.
export function useTop() { const i = useSafeAreaInsets(); return i.top > 0 ? i.top : 59; }

export function eventsOn(events: ScheduleEvent[], date: string) {
  return events.filter(e => !e.done && ((e.start && dateOf(e.start) === date) || (e.deadline && dateOf(e.deadline) === date) || (e.allDay && e.date === date)))
    .sort((a, b) => (a.start ?? a.deadline ?? '').localeCompare(b.start ?? b.deadline ?? ''));
}
const at = (e: ScheduleEvent) => (e.allDay ? '하루' : timeOf(e.start ?? e.deadline!));
const kindTag = (e: ScheduleEvent) => (e.kind === 'assignment' ? '마감' : e.kind === 'class' ? '수업' : e.kind === 'work' ? '알바' : e.kind === 'appointment' ? '약속' : e.kind === 'chore' ? '할 일' : '기타');

// 위쪽 흰색 페이드 + 민트 구슬 (모든 달력 화면 공통)
function TopFade({ onOrb }: { onOrb?: () => void }) {
  const top = useTop();
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { height: top + 35, bottom: undefined }]}>
      <Svg width="100%" height={top + 35} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs><LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#fff" stopOpacity={1} /><Stop offset="0.7" stopColor="#fff" stopOpacity={1} /><Stop offset="1" stopColor="#fff" stopOpacity={0} /></LinearGradient></Defs>
        <Rect x="0" y="0" width="100%" height={top + 35} fill="url(#fade)" />
      </Svg>
      {onOrb ? <Pressable onPress={onOrb} accessibilityLabel="보기 바꾸기" hitSlop={8} style={{ position: 'absolute', left: 315, top: top - 9 }}><View style={{ position: 'absolute', left: 13, top: 11, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.mint, ...figShadow.orb }} /><View style={{ position: 'absolute', left: 0, top: 0 }}><ViewOrb size={55} /></View><View style={{ width: 55, height: 55 }} /></Pressable> : null}
    </View>
  );
}

function MonthHeader({ y, title, onPrev, onNext, sub }: { y?: number; title: string; onPrev: () => void; onNext: () => void; sub?: string }) {
  return (
    <View>
      {y != null ? <Text style={{ fontFamily: F.suitL, fontSize: 15, lineHeight: 19, color: '#000' }}>{y}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 50, marginTop: y != null ? 6 : 0 }}>
        <Text style={{ flex: 1, fontFamily: F.p, fontSize: 42.4, lineHeight: 50, color: '#000' }}>{title}</Text>
        <Pressable hitSlop={10} onPress={onPrev} accessibilityLabel="이전"><Text style={st.arrow}>←</Text></Pressable>
        <Pressable hitSlop={10} onPress={onNext} accessibilityLabel="다음" style={{ marginLeft: 20 }}><Text style={st.arrow}>→</Text></Pressable>
      </View>
      {sub ? <Text style={{ fontFamily: F.suitL, fontSize: 14, color: 'rgba(0,0,0,0.5)', marginTop: 7 }}>{sub}</Text> : null}
    </View>
  );
}
const HLine = ({ mt = 0, mb = 0 }: { mt?: number; mb?: number }) => <View style={{ height: 0.5, backgroundColor: 'rgba(17,17,17,0.5)', marginTop: mt, marginBottom: mb, marginHorizontal: -1 }} />;

// ───────── 보기 다이얼 (321:1056) ─────────
const MODES: { m: CalMode; label: string; sel: string }[] = [
  { m: 'day', label: '하루', sel: '하루 보기' }, { m: 'week', label: '주간', sel: '주간 보기' },
  { m: 'month', label: '한 달', sel: '한 달 보기' }, { m: 'year', label: '1년', sel: '1년 보기' },
];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function Dial({ onClose, onPick }: { onClose: () => void; onPick: (m: CalMode) => void }) {
  const { calMode } = useApp();
  const top = useTop(); const cy = top + 379; // 피그마: 선택 카드 가운데 y=438 (상태 표시줄 59 포함)
  const start = Math.max(0, MODES.findIndex(x => x.m === calMode));
  const [p, setP] = useState(start); // 연속 위치
  const pRef = useRef(start); const base = useRef(start);
  const tilt = useRef(new Animated.Value(0)).current;
  const anim = useRef(new Animated.Value(start)).current;
  useEffect(() => { const id = anim.addListener(({ value }) => { pRef.current = value; setP(value); }); return () => anim.removeListener(id); }, [anim]);
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
    onPanResponderGrant: () => { anim.stopAnimation(); base.current = pRef.current; },
    onPanResponderMove: (_, g) => { anim.setValue(clamp(base.current - g.dy / 90, -0.4, 3.4)); tilt.setValue(clamp(g.vy * 16, -16, 16)); },
    onPanResponderRelease: () => {
      const to = clamp(Math.round(pRef.current), 0, 3);
      Animated.parallel([
        Animated.spring(anim, { toValue: to, useNativeDriver: false, friction: 7, tension: 60 }),
        Animated.spring(tilt, { toValue: 0, useNativeDriver: false, friction: 3, tension: 70 }),
      ]).start();
    },
  })).current;
  const rot = tilt.interpolate({ inputRange: [-16, 16], outputRange: ['16deg', '-16deg'] });
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 40 }]} {...pan.panHandlers}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(248,251,252,0.92)' }, Platform.OS === 'web' ? ({ backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' } as any) : null]} onPress={onClose} />
      {/* 오른쪽 민트 링 — 피그마 wheel/ring: 지름 744, 가운데 (650, 436), 화면 안쪽 호만 보이고 위아래 끝은 흐려져요 */}
      <Svg pointerEvents="none" width={393} height={852} viewBox="0 0 393 852" style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <LinearGradient id="ringG" x1="0" y1={cy - 262} x2="0" y2={cy + 262} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#A8FFF6" stopOpacity={0} /><Stop offset="0.3" stopColor="#009DB1" stopOpacity={1} /><Stop offset="0.7" stopColor="#009DB1" stopOpacity={1} /><Stop offset="1" stopColor="#A8FFF6" stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="ringGlow" x1="0" y1={cy - 262} x2="0" y2={cy + 262} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#8DFFF4" stopOpacity={0} /><Stop offset="0.3" stopColor="#8DFFF4" stopOpacity={0.55} /><Stop offset="0.7" stopColor="#8DFFF4" stopOpacity={0.55} /><Stop offset="1" stopColor="#8DFFF4" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={`M 382.4 ${cy - 260.4} A 372 372 0 0 0 382.4 ${cy + 256.4}`} stroke="url(#ringGlow)" strokeWidth={7} fill="none" />
        <Path d={`M 382.4 ${cy - 260.4} A 372 372 0 0 0 382.4 ${cy + 256.4}`} stroke="url(#ringG)" strokeWidth={1.6} fill="none" />
      </Svg>
      {/* 위 구슬은 흐림 위에 그대로 (피그마 Group 31) */}
      <Pressable onPress={onClose} style={{ position: 'absolute', left: 322, top: top - 8 }} accessibilityLabel="닫기"><ViewOrb size={55} /></Pressable>
      {MODES.map((x, i) => {
        const d = i - p; const ad = Math.abs(d);
        const yC = cy + d * 90 + (d > 1 ? (d - 1) * -4 : 0);
        const cardOp = clamp(1 - ad * 2, 0, 1); const smallOp = clamp(ad * 2, 0, 1);
        const far = ad >= 1.5; const xs = 141 + 57 * ad - 4 * ad * ad; // 작은 항목의 x (피그마: 1칸 194, 2칸 239)
        return (
          <React.Fragment key={x.m}>
            {cardOp > 0.01 ? (
              <Animated.View style={{ position: 'absolute', left: 141, top: yC - 32.5, opacity: cardOp, transform: [{ rotate: rot }] }}>
                <Pressable onPress={() => onPick(x.m)} style={st.dialCard}>
                  <View style={{ position: 'absolute', left: 7, top: 8 }}><SelectedOrb size={48} /></View>
                  <Text style={{ marginLeft: 66, fontFamily: F.dreamM, fontSize: 20, letterSpacing: -0.4, color: '#111' }}>{x.sel}</Text>
                </Pressable>
              </Animated.View>
            ) : null}
            {smallOp > 0.01 && ad < 2.6 ? (
              <Animated.View style={{ position: 'absolute', left: xs, top: yC - 11, opacity: smallOp * (far ? 0.5 : 1), flexDirection: 'row', alignItems: 'center', transform: [{ rotate: rot }] }}>
                <Pressable onPress={() => onPick(x.m)} style={{ flexDirection: 'row', alignItems: 'center' }} hitSlop={8}>
                  <View style={{ opacity: far ? 0.25 : 0.49 }}><GrayOrb size={far ? 20 : 22} /></View>
                  <Text style={{ marginLeft: far ? 6 : 9, fontFamily: F.suitM, fontSize: far ? 14 : 15, color: '#6A6A74', opacity: far ? 0.45 : 0.9 }}>{x.label}</Text>
                </Pressable>
              </Animated.View>
            ) : null}
          </React.Fragment>
        );
      })}
    </View>
  );
}

// 첫 방문 안내 말풍선 (298:4292) — 한 번만
let hintShown = false;
function OrbHint() {
  const top = useTop();
  const op = useRef(new Animated.Value(hintShown ? 0 : 1)).current;
  const [on, setOn] = useState(!hintShown);
  useEffect(() => { if (!on) return; hintShown = true; const t = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 400, useNativeDriver: false }).start(() => setOn(false)), 3500); return () => clearTimeout(t); }, []);
  if (!on) return null;
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 123, top: top + 5, opacity: op, zIndex: 30 }}>
      <View style={{ width: 194, height: 27, borderRadius: 999, backgroundColor: '#F3F3F6', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: F.suitM, fontSize: 12, color: 'rgba(17,17,17,0.35)' }}>구슬을 누르면 보기를 바꿀 수 있어요</Text>
      </View>
      <View style={{ position: 'absolute', right: -3, top: 8.5, width: 10, height: 10, backgroundColor: '#F3F3F6', borderRadius: 1.5, transform: [{ rotate: '45deg' }] }} />
    </Animated.View>
  );
}

// 보던 달력 상태 (뒤로 돌아올 때 복원)
const calMemo: { route: any; ym: { y: number; m: number }; sel?: string; week: { anchor: string; sel: string } | null } = { route: null, ym: { y: 0, m: 0 }, week: null };
// ───────── 달력 탭 (한 달 · 주간 · 1년) ─────────
export function CalendarScreen() {
  const { calMode, setCalMode, today, events, statuses, navigate, reset, route } = useApp();
  const top = useTop();
  const t = info(today);
  // 상세에 갔다가 '뒤로' 오면 보던 달·주·선택한 날 그대로 (같은 달력 화면이면 기억), 탭으로 새로 오면 오늘로
  const same = calMemo.route === route;
  if (!same) calMemo.week = null;  // 탭으로 새로 들어오면 주간도 이번 주부터
  const seen = useRef(route); const [gen, setGen] = useState(0);
  const [ym, setYm] = useState(same ? calMemo.ym : { y: t.y, m: t.m });
  const [dial, setDial] = useState(false);
  const [sheet, setSheet] = useState<string | null>(null);
  const [sel, setSel] = useState<string | undefined>(same ? calMemo.sel : undefined);
  useEffect(() => { if (seen.current !== route) { seen.current = route; setSel(undefined); setSheet(null); setYm({ y: t.y, m: t.m }); calMemo.week = null; setGen(g => g + 1); } }, [route]);
  useEffect(() => { calMemo.route = route; calMemo.ym = ym; calMemo.sel = sel; }, [route, ym, sel]);
  const risks = useMemo(() => riskByDate(statuses), [statuses]);
  // 다른 탭에 갔다 오면 다시 오늘이 선택된 이번 달로 돌아와요 (다른 날 선택은 그때만)
  const moveMonth = (d: number) => { let m = ym.m + d, y = ym.y; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } setYm({ y, m }); };
  const pick = (m: CalMode) => { setDial(false); if (m === 'day') { reset([{ name: 'calendar' }, { name: 'day', date: today }]); return; } setCalMode(m); };
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={{ paddingTop: top + 35, paddingHorizontal: 29, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {calMode === 'year' ? <YearView y={ym.y} setY={y => setYm({ ...ym, y })} onPick={m => { setYm({ y: ym.y, m }); setCalMode('month'); }} onThisMonth={() => { setYm({ y: t.y, m: t.m }); setCalMode('month'); }} />
          : calMode === 'week' ? <WeekView key={gen} onPick={d => setSheet(d)} />
          : <MonthView y={ym.y} m={ym.m} risks={risks} onPrev={() => moveMonth(-1)} onNext={() => moveMonth(1)} onPick={d => { setSel(d); setSheet(d); }} selected={sel} />}
      </ScrollView>
      <TopFade onOrb={() => setDial(true)} />
      <OrbHint />
      {sheet ? <DaySheet date={sheet} onClose={() => setSheet(null)} onAdd={() => { setSheet(null); navigate({ name: 'add', date: sheet }); }} onOpen={id => { setSheet(null); navigate({ name: 'detail', id }); }} onDay={() => { const d = sheet; setSheet(null); navigate({ name: 'day', date: d }); }} /> : null}
      {!sheet && !dial ? <BottomTab active="calendar" /> : null}
      {dial ? <Dial onClose={() => setDial(false)} onPick={pick} /> : null}
    </View>
  );
}

// 한 달 (219:318)
function MonthView({ y, m, risks, onPrev, onNext, onPick, selected }: { y: number; m: number; risks: Record<string, Risk>; onPrev: () => void; onNext: () => void; onPick: (d: string) => void; selected?: string }) {
  const [pick, setPick] = useState<null | 'danger' | 'all' | 'tight'>(null);
  // 교수님 피드백: 아래에 펼치지 않고 따로 '마감 목록' 페이지로 넘어가요
  const onStat = (k: 'danger' | 'all' | 'tight') => navigate({ name: 'risks', tab: k, ym });
  const { events, statuses: all, today, navigate } = useApp();
  // 아래 위험·마감·빠듯 숫자와 목록은 지금 보고 있는 달의 마감만 세요
  const ym = `${y}-${pad(m)}`;
  const statuses = all.filter(s => s.task.deadline!.slice(0, 7) === ym);
  useEffect(() => { setPick(null); }, [ym]);
  const n = daysInMonth(y, m); const first = firstWeekday(y, m);
  const cells: (number | 0)[] = [...Array(first).fill(0), ...Array.from({ length: n }, (_, k) => k + 1)];
  while (cells.length % 7) cells.push(0);
  const rows = cells.length / 7;
  const count = (r: Risk) => statuses.filter(s => s.risk === r).length;
  const danger = statuses.filter(s => s.risk === 'danger');
  // 피그마 달력1: 민트 카드에 위험한 마감 먼저, 그다음 여유 있는 마감 (빠듯한 날은 달력 별로 보여줘요)
  const order = { danger: 0, ok: 1, tight: 2 } as Record<string, number>;
  const upcoming = statuses.filter(s => dateOf(s.task.deadline!) >= today).sort((a, b) => order[a.risk] - order[b.risk] || a.task.deadline!.localeCompare(b.task.deadline!)).slice(0, 2);
  return (
    <View>
      <MonthHeader y={y} title={MONTH_EN[m - 1]} onPrev={onPrev} onNext={onNext} />
      <HLine mt={15} />
      {/* 요일 */}
      <View style={{ flexDirection: 'row', marginTop: 53, marginLeft: 5 }}>
        {WD.map(w => <Text key={w} style={{ width: 48, textAlign: 'center', paddingRight: 10, fontFamily: F.suit, fontSize: 13, lineHeight: 16, color: '#000' }}>{w}</Text>)}
      </View>
      <View style={{ marginTop: 14, marginLeft: 5 }}>
        {Array.from({ length: rows }, (_, r) => (
          <View key={r} style={{ flexDirection: 'row', marginBottom: r === rows - 1 ? 0 : 8 }}>
            {cells.slice(r * 7, r * 7 + 7).map((d, c) => {
              if (!d) return <View key={c} style={{ width: 38, height: 57, marginRight: c === 6 ? 0 : 10 }} />;
              const date = ymd(y, m, d); const risk = risks[date];
              // 누른 날이 선택돼요 (처음엔 오늘). 선택 = 검정 칸 · 기호 없으면 민트 원 · 빠듯 별은 흰색 · 글자는 검정
              const isT = date === (selected ?? today);
              const evs = eventsOn(events, date); const has = evs.length > 0;
              // 그날 있는 일정 수만큼 색 막대 (과제·마감 = 분홍, 수업 = 파랑, 그 밖 = 검정)
              const parts: string[] = evs.map(e => (e.kind === 'assignment' ? colors.magenta : e.kind === 'class' ? colors.blue : colors.black)).map(c => (c === colors.black && date === (selected ?? today) ? '#FFFFFF' : c));
              const bg = isT ? '#111111' : has || risk ? '#EAEAEA' : '#FFFFFF';
              let mark: React.ReactNode = null; let numColor = '#000';
              if (isT && risk === 'danger') { mark = <View style={{ position: 'absolute', left: 3, top: 1 }}><DangerStar8 size={32} /></View>; numColor = '#000'; }
              else if (isT && risk === 'tight') { mark = <View style={{ position: 'absolute', left: 6.5, top: 4 }}><TightStar4 size={24} color="#FFFFFF" /></View>; numColor = '#000'; }
              else if (isT && has) { mark = <View style={[st.dot25, { backgroundColor: colors.blue }]} />; numColor = '#fff'; } // 안전(파란 원)은 선택돼도 그대로
              else if (isT) { mark = <View style={[st.dot25, { backgroundColor: colors.mint }]} />; numColor = '#000'; } // 일정 없는 빈 날만 민트
              else if (risk === 'danger') { mark = <View style={{ position: 'absolute', left: 3, top: 1 }}><DangerStar8 size={32} /></View>; numColor = '#fff'; }
              else if (risk === 'tight') { mark = <View style={{ position: 'absolute', left: 6.5, top: 4 }}><TightStar4 size={24} /></View>; numColor = '#fff'; }
              else if (has) { mark = <View style={[st.dot25, { backgroundColor: colors.blue }]} />; numColor = '#fff'; }
              return (
                <Pressable key={c} onPress={() => onPick(date)} accessibilityLabel={`${m}월 ${d}일`} style={{ width: 38, height: 57, borderRadius: 5, backgroundColor: bg, marginRight: c === 6 ? 0 : 10 }}>
                  {mark}
                  <View style={{ position: 'absolute', left: 6, top: 4, width: 25, height: 25, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: F.interM, fontSize: 12, color: numColor }}>{d}</Text>
                  </View>
                  {parts.length ? <View style={{ position: 'absolute', left: 8, top: 48.5, width: 22, overflow: 'hidden' }}><KindBar parts={parts} /></View> : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <HLine mt={18} />
      {/* 위험 · 마감 · 빠듯 */}
      <View style={{ flexDirection: 'row', marginTop: 14 }}>
        <Stat n={count('danger')} label="위험" en="Danger" big color={colors.magenta} on={pick === 'danger' ? PRESS.danger : undefined} onPress={() => onStat('danger')} />
        <Stat n={statuses.length} label="마감" en="Deadline" on={pick === 'all' ? PRESS.all : undefined} onPress={() => onStat('all')} />
        <Stat n={count('tight')} label="빠듯" en="Tight" last on={pick === 'tight' ? PRESS.tight : undefined} onPress={() => onStat('tight')} />
        <GlowDot style={{ position: 'absolute', left: 102, top: 30 }} />
        <GlowDot style={{ position: 'absolute', left: 217, top: 30 }} />
      </View>
      {pick ? (() => {
        const list = statuses.filter(x => (pick === 'all' ? true : x.risk === pick)).sort((a, b) => a.task.deadline!.localeCompare(b.task.deadline!));
        // 위험 = 분홍 카드, 빠듯 = 검정 카드, 마감 = 민트 카드
        // 위험 = 분홍 카드, 빠듯 = 효과 있는 흰 카드, 마감 = 민트 카드
        const red = pick === 'danger'; const fg = red ? '#fff' : '#000';
        const tagOf = (r: Risk) => (r === 'danger' ? '위험' : r === 'tight' ? '빠듯' : '안정');
        return (
          <View style={[st.upcoming, pick === 'danger' && { backgroundColor: colors.magenta }, pick === 'tight' && ({ backgroundColor: '#FBFBFB', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any)]}>
            <Text style={{ fontFamily: F.pM, fontSize: 13, lineHeight: 15, color: fg }}>{pick === 'danger' ? '위험한 마감' : pick === 'tight' ? '빠듯한 마감' : '모든 마감'}</Text>
            {list.length ? list.map((s2, i) => {
              const short = s2.needed - s2.remaining; const dd = Math.round((toHours(dateOf(s2.task.deadline!) + 'T00:00') - toHours(today + 'T00:00')) / 24);
              return (
                <Pressable key={s2.task.id} onPress={() => navigate({ name: 'detail', id: s2.task.id })}>
                  {i ? <View style={{ height: 0.5, backgroundColor: red ? 'rgba(255,255,255,0.8)' : '#111', marginTop: 20 }} /> : null}
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 20 }}>
                    <Text style={{ width: 64, fontFamily: F.interL, fontSize: 14, color: fg }}>{dotDate(s2.task.deadline!)}</Text>
                    <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.inter, fontSize: 15, color: fg }}>{s2.task.title}</Text>
                    {pick === 'all' ? <Text style={{ fontFamily: F.suitSB, fontSize: 13, color: fg, marginRight: 10 }}>{tagOf(s2.risk)}</Text> : null}
                    <Text style={{ fontFamily: F.suit, fontSize: 14, color: fg }}>{short > 0.05 ? `-${fmtH(short)}h` : dd <= 0 ? 'D-day' : `D-${dd}`}</Text>
                  </View>
                </Pressable>
              );
            }) : <Text style={{ fontFamily: F.suit, fontSize: 14, color: fg, marginTop: 20 }}>{pick === 'danger' ? '위험한 마감이 없어요' : pick === 'tight' ? '빠듯한 마감이 없어요' : '마감이 없어요'}</Text>}
            <Pressable onPress={() => setPick(null)} style={{ alignSelf: 'flex-start', marginTop: 22, height: 29, paddingHorizontal: 13, borderRadius: 14.5, backgroundColor: red ? 'rgba(255,255,255,0.25)' : pick === 'tight' ? '#F2F2F5' : 'rgba(255,255,255,0.55)', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.suitM, fontSize: 13, color: fg }}>×  닫기</Text>
            </Pressable>
          </View>
        );
      })() : upcoming.length ? (
        <View style={st.upcoming}>
          <Text style={{ fontFamily: F.pM, fontSize: 13, lineHeight: 15, color: '#000' }}>다가오는 마감</Text>
          {upcoming.map((s, i) => {
            const short = s.needed - s.remaining; const dd = Math.round((toHours(dateOf(s.task.deadline!) + 'T00:00') - toHours(today + 'T00:00')) / 24);
            const fg = '#000';
            return (
              <Pressable key={s.task.id} onPress={() => navigate({ name: 'detail', id: s.task.id })}>
                {i ? <View style={{ height: 0.5, backgroundColor: '#111', marginTop: 20 }} /> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: i ? 20 : 20 }}>
                  <Text style={{ width: 64, fontFamily: F.interL, fontSize: 14, color: fg }}>{dotDate(s.task.deadline!)}</Text>
                  <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.inter, fontSize: 15, color: fg }}>{s.task.title}</Text>
                  <Text style={{ fontFamily: F.suit, fontSize: 14, color: fg }}>{short > 0.05 ? `-${fmtH(short)}h` : dd <= 0 ? 'D-day' : `D-${dd}`}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
// 눌린 탭 표시 (238:8185): 1px 테두리 + 안쪽 은은한 빛 — 위험·마감·빠듯 모두 같은 방식, 각자 카드 색으로
const PRESS = { danger: ['#FF2EA6', '#FFA6D9'], all: ['#0BD4C0', '#A8FFF6'], tight: ['#111111', '#8E8E98'] } as Record<string, [string, string]>;
function Stat({ n, label, en, big, color, last, on, onPress }: { n: number; label: string; en: string; big?: boolean; color?: string; last?: boolean; on?: [string, string]; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={`${label} 일정 보기`} style={[st.stat, figShadow.card, { marginRight: last ? 0 : 10, borderWidth: 1, borderColor: on ? on[0] : 'transparent' }, on && ({ boxShadow: `4px 4px 6px rgba(0,0,0,0.10), inset 0px 0px 6px ${on[1]}` } as any)]}>
      <Text style={{ fontFamily: F.pSB, fontSize: big ? 25 : 20, lineHeight: big ? 29 : 24, color: color ?? '#111', marginTop: big ? 0 : 3 }}>{n}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 4 }}>
        <Text style={{ fontFamily: F.suit, fontSize: 14, color: '#000' }}>{label}</Text>
        <Text style={{ fontFamily: F.suitL, fontSize: 10, color: '#9B9B9B', marginLeft: 4 }}>{en}</Text>
      </View>
    </Pressable>
  );
}

// 날짜를 누르면 아래에서 올라오는 하루 시트 (321:784)
function DaySheet({ date, onClose, onAdd, onOpen, onDay }: { date: string; onClose: () => void; onAdd: () => void; onOpen: (id: string) => void; onDay: () => void }) {
  const { events, statuses } = useApp();
  const list = eventsOn(events, date);
  const risk = statuses.filter(s => dateOf(s.task.deadline!) === date);
  const danger = risk.find(s => s.risk === 'danger'); const tight = risk.find(s => s.risk === 'tight');
  const y = useRef(new Animated.Value(460)).current;
  useEffect(() => { Animated.timing(y, { toValue: 0, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, []);
  const i = info(date);
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 30 }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="닫기" />
      <Animated.View style={[st.sheet, figShadow.sheet, { transform: [{ translateY: y }] }]}>
        <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#DBDBDB', marginTop: 15 }} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 29, paddingHorizontal: 29 }}>
          <Pressable onPress={onDay} style={{ flexDirection: 'row', alignItems: 'baseline', flex: 1 }} accessibilityLabel="하루 보기">
            <Text style={{ fontFamily: F.p, fontSize: 35, lineHeight: 41, color: '#000' }}>{dotDate(date)}</Text>
            <Text style={{ fontFamily: F.pL, fontSize: 18, color: '#000', marginLeft: 14 }}>{WD[i.wd]}요일</Text>
          </Pressable>
          {danger || tight ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              {danger ? <DangerStar8 size={15} /> : <TightStar4 size={14} />}
              <Text style={{ fontFamily: F.suit, fontSize: 14, color: danger ? colors.magenta : '#111', marginLeft: 6 }}>{danger ? '위험' : '빠듯'}</Text>
            </View>
          ) : null}
        </View>
        <ScrollView style={{ maxHeight: 190, marginTop: 27 }} contentContainerStyle={{ paddingHorizontal: 29 }}>
          {list.length ? list.map((e, k) => {
            const isD = e.kind === 'assignment' && risk.find(s => s.task.id === e.id && s.risk === 'danger');
            const short = isD ? isD.needed - isD.remaining : 0;
            return (
              <Pressable key={e.id} onPress={() => onOpen(e.id)}>
                {k ? <View style={{ height: 0.5, backgroundColor: 'rgba(17,17,17,0.5)', marginHorizontal: -2, marginVertical: 19 }} /> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
                  <Text style={{ width: 75, fontFamily: F.suitL, fontSize: 14, color: '#000' }}>{at(e)}</Text>
                  <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.suit, fontSize: 15, color: '#000' }}>{e.title}{e.kind === 'assignment' ? ' 마감' : ''}</Text>
                  <Text style={{ fontFamily: F.suit, fontSize: 14, color: isD ? colors.magenta : '#000' }}>{isD ? `-${fmtH(short)}h` : kindTag(e)}</Text>
                </View>
              </Pressable>
            );
          }) : <Text style={{ fontFamily: F.suit, fontSize: 15, color: 'rgba(0,0,0,0.4)', paddingHorizontal: 6 }}>아직 일정이 없어요</Text>}
        </ScrollView>
        <View style={{ paddingHorizontal: 29, marginTop: 35 }}>
          <Pressable onPress={onAdd} style={[st.addBar, figShadow.soft]} accessibilityLabel="이 날에 할 일 추가">
            <Text style={{ flex: 1, fontFamily: F.suit, fontSize: 15, color: 'rgba(17,17,17,0.3)' }}>이 날에 할 일 추가</Text>
            <CloverPlus size={36} />
          </Pressable>
          <Text style={{ fontFamily: F.suit, fontSize: 14, color: 'rgba(0,0,0,0.4)', marginTop: 12 }}>입력 후 +를 누르고 도미노를 먼저 확인해요</Text>
        </View>
      </Animated.View>
    </View>
  );
}

// 주간 (432:45) — 일요일부터, 9시~21시, 1시간 = 36px
const KIND_BLOCK: Record<string, { bg: string; fg: string }> = {
  class: { bg: '#3157FF', fg: '#fff' }, assignment: { bg: '#0BD4C0', fg: '#111' }, appointment: { bg: '#DADAE0', fg: '#111' },
  work: { bg: '#DADAE0', fg: '#111' }, chore: { bg: '#DADAE0', fg: '#111' }, other: { bg: '#DADAE0', fg: '#111' },
};
function WeekView({ onPick }: { onPick: (d: string) => void }) {
  const { today, events, statuses, navigate } = useApp();
  const [anchor, setAnchor] = useState(calMemo.week?.anchor ?? today);
  // 누른 날이 선택돼요 (처음엔 오늘): 검정 원 + 흰 숫자, 그 날 세로줄은 옅은 회색
  const [sel, setSel] = useState(calMemo.week?.sel ?? today);
  useEffect(() => { calMemo.week = { anchor, sel }; }, [anchor, sel]);
  const sun = addDays(anchor, -info(anchor).wd);
  const days = Array.from({ length: 7 }, (_, k) => addDays(sun, k));
  const mi = info(addDays(sun, 3));
  const risks = useMemo(() => riskByDate(statuses), [statuses]);
  const H0 = 9, H1 = 21, RH = 36;
  return (
    <View>
      <MonthHeader y={mi.y} title={MONTH_EN[mi.m - 1]} onPrev={() => setAnchor(addDays(anchor, -7))} onNext={() => setAnchor(addDays(anchor, 7))} />
      <HLine mt={15} />
      <View style={{ marginTop: 43, flexDirection: 'row', marginLeft: 22 }}>
        {days.map((d, k) => {
          const isT = d === today; const dg = risks[d] === 'danger'; const on = d === sel;
          return (
            <Pressable key={d} onPress={() => { setSel(d); onPick(d); }} accessibilityLabel={`${info(d).m}월 ${info(d).d}일`} style={{ width: 45, alignItems: 'center' }}>
              <Text style={{ fontFamily: F.suitM, fontSize: 12, lineHeight: 15, color: k === 0 ? '#E0457B' : '#8E8E98' }}>{WD[k]}</Text>
              <View style={{ marginTop: 4, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#111111' : isT ? colors.mint : dg ? colors.magenta : 'transparent', borderWidth: on && (isT || dg) ? 2 : 0, borderColor: isT ? colors.mint : colors.magenta }}>
                <Text style={{ fontFamily: F.suitSB, fontSize: 13, color: on || isT || dg ? '#fff' : '#111' }}>{info(d).d}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={{ marginTop: 5, height: (H1 - H0) * RH + 1 }}>
        {days.includes(sel) ? <View pointerEvents="none" style={{ position: 'absolute', left: 22 + days.indexOf(sel) * 45, width: 44, top: 0, bottom: 0, borderRadius: 8, backgroundColor: '#F4F4F7' }} /> : null}
        {Array.from({ length: H1 - H0 + 1 }, (_, k) => (
          <View key={k} style={{ position: 'absolute', top: k * RH, left: 0, right: 0, flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ width: 22, fontFamily: F.suit, fontSize: 10, color: '#A3A3AC', marginTop: -12 }}>{H0 + k}</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: '#ECECF0' }} />
          </View>
        ))}
        {days.map((d, di) => eventsOn(events, d).filter(e => !e.allDay).map(e => {
          const s = e.start ? toHours(e.start) : toHours(e.deadline!) - 1; const en = e.end ? toHours(e.end) : toHours(e.deadline!);
          const day0 = toHours(d + 'T00:00');
          const y0 = (s - day0 - H0) * RH; const y1 = (en - day0 - H0) * RH;
          if (y1 <= 0 || y0 >= (H1 - H0) * RH) return null;
          const isDead = e.kind === 'assignment' && !e.start;
          const c = isDead ? { bg: colors.magenta, fg: '#fff' } : KIND_BLOCK[e.kind] ?? KIND_BLOCK.other;
          return (
            <Pressable key={e.id} onPress={() => navigate({ name: 'detail', id: e.id })} style={{ position: 'absolute', left: 22 + di * 45 + 1, width: 42, top: Math.max(0, y0) + 1, height: Math.max(28, Math.min(y1, (H1 - H0) * RH) - Math.max(0, y0) - 2), borderRadius: 6, backgroundColor: c.bg, paddingHorizontal: 4, paddingTop: 5, overflow: 'hidden' }}>
              <Text numberOfLines={3} style={{ fontFamily: F.suitSB, fontSize: 10, lineHeight: 12, letterSpacing: -0.3, color: c.fg }}>{isDead ? '마감' : e.title}</Text>
            </Pressable>
          );
        }))}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 16, gap: 14 }}>
        {[['수업', '#3157FF'], ['과제', '#0BD4C0'], ['알바 · 약속', '#DADAE0'], ['위험', '#FF2EA6']].map(([l, c]) => (
          <View key={l} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: c, marginRight: 5 }} />
            <Text style={{ fontFamily: F.suit, fontSize: 11, color: '#6A6A74' }}>{l}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// 1년 (238:6782)
function YearView({ y, setY, onPick, onThisMonth }: { y: number; setY: (y: number) => void; onPick: (m: number) => void; onThisMonth: () => void }) {
  const { today } = useApp();
  const t = info(today);
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 30 && Math.abs(g.dy) > Math.abs(g.dx) * 2,
    onPanResponderRelease: (_, g) => { if (g.dy < -60) setYRef.current(yRef.current + 1); else if (g.dy > 60) setYRef.current(yRef.current - 1); },
  })).current;
  const yRef = useRef(y); yRef.current = y; const setYRef = useRef(setY); setYRef.current = setY;
  return (
    <View {...pan.panHandlers}>
      <View style={{ marginTop: 16 }}>
        <MonthHeader title={String(y)} onPrev={() => setY(y - 1)} onNext={() => setY(y + 1)} sub="위아래로 밀면 연도가 바뀌어요" />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 38, rowGap: 23 }}>
        {Array.from({ length: 12 }, (_, k) => {
          const m = k + 1; const n = daysInMonth(y, m); const first = firstWeekday(y, m);
          const isThis = y === t.y && m === t.m;
          const cells = [...Array(first).fill(0), ...Array.from({ length: n }, (_, j) => j + 1)];
          return (
            <Pressable key={m} onPress={() => onPick(m)} style={{ width: 104 }}>
              <Text style={{ fontFamily: F.suit, fontSize: 12.6, lineHeight: 18, color: isThis ? colors.mint : '#111' }}>{m}월</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 2 }}>
                {cells.map((d, j) => {
                  const isT = d && isThis && d === t.d; const sun = j % 7 === 0;
                  return (
                    <View key={j} style={{ width: 104 / 7, height: 14.5, alignItems: 'center', justifyContent: 'center' }}>
                      {d ? <View style={isT ? { width: 12, height: 12, borderRadius: 6, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center' } : null}>
                        <Text style={{ fontFamily: F.suitM, fontSize: 7.8, color: isT ? '#fff' : sun && isThis ? colors.magenta : '#111' }}>{d}</Text>
                      </View> : null}
                    </View>
                  );
                })}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={onThisMonth} style={[st.thisMonth, figShadow.soft]}><Text style={{ fontFamily: F.dreamM, fontSize: 15, color: '#111' }}>이번 달로</Text></Pressable>
    </View>
  );
}

// ───────── 오늘 탭 (238:8475) · 빈 날 (238:8871) ─────────
export function TodayScreen() {
  const { today, now, events, statuses, navigate, reset, setCalMode, reviewDanger } = useApp();
  const top = useTop();
  const [dial, setDial] = useState(false);
  const list = urlFlag('emptyday') ? [] : eventsOn(events, today).filter(e => !e.allDay);
  const i = info(today);
  const nowH = toHours(now);
  const leftH = list.reduce((s, e) => { if (!e.start || !e.end) return s; const a = Math.max(toHours(e.start), nowH), b = toHours(e.end); return s + Math.max(0, b - a); }, 0);
  const hh = Math.floor(leftH + 1e-6); const mm = Math.round((leftH - hh) * 60);
  const focus = [...statuses].sort((a, b) => (a.risk === 'danger' ? -1 : 0) - (b.risk === 'danger' ? -1 : 0) || a.task.deadline!.localeCompare(b.task.deadline!))[0];
  const danger = statuses.find(s => s.risk === 'danger');
  const pick = (m: CalMode) => { setDial(false); if (m === 'day') { reset([{ name: 'calendar' }, { name: 'day', date: today }]); return; } setCalMode(m); reset({ name: 'calendar' }); };
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 29, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 35 }}>
          <Text style={{ fontFamily: F.p, fontSize: 42.4, lineHeight: 50, color: '#000' }}>{dotDate(today)}</Text>
          <Text style={{ fontFamily: F.dreamL, fontSize: 15, letterSpacing: 1.2, color: '#000', marginLeft: 15 }}>{WD[i.wd]}요일</Text>
        </View>
        {!list.length ? <EmptyDay onAdd={() => navigate({ name: 'add', date: today })} /> : <>
          <Text style={{ fontFamily: F.pM, fontSize: 60, lineHeight: 71, color: '#111', marginTop: 46 }}>{hh}h{mm ? ` ${mm}m` : ''}</Text>
          <Text style={{ fontFamily: F.suit, fontSize: 15, color: '#000', marginTop: 9 }}>오늘 남은 작업 시간</Text>
          {focus ? <>
            <Text style={{ fontFamily: F.suit, fontSize: 14, color: colors.magenta, marginTop: 36 }}>지금 할 일</Text>
            <Pressable onPress={() => navigate({ name: 'detail', id: focus.task.id })}>
              <Text style={{ fontFamily: F.suitM, fontSize: 18, color: '#000', marginTop: 18 }}>{focus.task.title}</Text>
              <Text style={{ fontFamily: F.suit, fontSize: 14, color: '#000', marginTop: 9 }}>마감 {dotDate(focus.task.deadline!)} {timeOf(focus.task.deadline!)} · {fmtH(Math.min(focus.remaining, focus.needed))} / {fmtH(focus.needed)} 시간</Text>
            </Pressable>
            <View style={{ height: 7, borderRadius: 3.5, backgroundColor: '#E2E2E2', marginTop: 18, overflow: 'hidden' }}>
              <View style={{ height: 7, borderRadius: 3.5, backgroundColor: colors.mint, width: `${Math.round(Math.min(1, focus.remaining / Math.max(focus.needed, 0.1)) * 100)}%` }} />
            </View>
          </> : null}
          {danger ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 60 }}>
              <View style={{ alignSelf: 'flex-start', marginTop: 1 }}><DangerStar8 size={19} /></View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ fontFamily: F.suitM, fontSize: 15, color: '#000' }}>{WD[info(danger.task.deadline!).wd]}요일 {danger.task.title}</Text>
                <Text style={{ fontFamily: F.suit, fontSize: 14, color: colors.magenta, marginTop: 4 }}>{fmtH(danger.needed - danger.remaining)}시간이 부족해요!</Text>
              </View>
              <Pressable onPress={() => reviewDanger(danger.task.id)} style={[st.altBtn, figShadow.soft]}><Text style={{ fontFamily: F.suitM, fontSize: 14, color: '#fff' }}>대안 보기</Text></Pressable>
            </View>
          ) : null}
          <View style={[st.todayCard, figShadow.row]}>
            <Text style={{ fontFamily: F.pM, fontSize: 13, color: '#111', marginLeft: 16, marginBottom: 19 }}>오늘 일정</Text>
            {list.slice(0, 5).map(e => {
              const s = toHours(e.start!), en = toHours(e.end ?? e.start!);
              const state = en <= nowH ? '완료' : s <= nowH ? '진행중' : '예정';
              return (
                <Pressable key={e.id} onPress={() => navigate({ name: 'detail', id: e.id })} style={[st.todayRow, state === '완료' ? { backgroundColor: '#FBFBFB' } : { borderWidth: 1, borderColor: 'rgba(246,248,248,0.35)' }]}>
                  <Text style={{ width: 66, fontFamily: F.suit, fontSize: 14, color: '#000' }}>{timeOf(e.start!)}</Text>
                  <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.suitM, fontSize: 15, color: '#000' }}>{e.title}</Text>
                  <Text style={{ fontFamily: F.suitSB, fontSize: 14, color: '#000' }}>{state}</Text>
                </Pressable>
              );
            })}
          </View>
        </>}
      </ScrollView>
      <TopFade onOrb={() => setDial(true)} />
      {!dial ? <BottomTab active="today" /> : null}
      {dial ? <Dial onClose={() => setDial(false)} onPick={pick} /> : null}
    </View>
  );
}

// 빈 날 — 가운데 블록이 위에서 한 번 내려와요
function EmptyDay({ onAdd }: { onAdd: () => void }) {
  const drop = useRef(new Animated.Value(-260)).current;
  useEffect(() => { Animated.spring(drop, { toValue: 0, useNativeDriver: false, friction: 6, tension: 40 }).start(); }, []);
  return (
    <View style={{ alignItems: 'center', marginTop: 98 }}>
      <View style={{ width: 221, height: 163 }}>
        <View style={{ position: 'absolute', left: 0, top: 43 }}><EmptySide width={64} /></View>
        <Animated.View style={{ position: 'absolute', left: 79, top: 0, transform: [{ translateY: drop }] }}><EmptyMid width={63} /></Animated.View>
        <View style={{ position: 'absolute', left: 157, top: 43 }}><EmptySide width={64} /></View>
      </View>
      <Text style={{ fontFamily: F.dreamM, fontSize: 20, letterSpacing: -0.2, color: '#000', marginTop: 69 }}>오늘은 비어 있어요</Text>
      <Text style={{ fontFamily: F.suitL, fontSize: 15, letterSpacing: -0.15, color: '#000', marginTop: 9 }}>일정을 추가하면 도미노가 세워져요</Text>
      <Pressable onPress={onAdd} style={[st.emptyBtn, figShadow.soft]}><Text style={{ fontFamily: F.dreamM, fontSize: 13, color: '#111' }}>일정 추가</Text></Pressable>
    </View>
  );
}

// ───────── 하루 (229:1550 / 229:1793) ─────────
export function DayScreen({ date }: { date: string }) {
  const { events, statuses, navigate, reset, back, today, now, reviewDanger } = useApp();
  const top = useTop();
  const list = eventsOn(events, date);
  const ss = statuses.filter(s => dateOf(s.task.deadline!) === date);
  const danger = ss.find(s => s.risk === 'danger'); const tight = ss.find(s => s.risk === 'tight');
  const main = danger ?? tight ?? ss[0];
  const nowH = toHours(now);
  const pastList = date === today ? list.filter(e => e.end && toHours(e.end) <= nowH) : [];
  const [open, setOpen] = useState(false);
  const shown = open ? list : list.filter(e => !pastList.includes(e));
  const i = info(date);
  const go = (d: string) => reset([{ name: 'calendar' }, { name: 'day', date: d }]);
  const pin = usePinTop();
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 28, paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        <View style={[{ flexDirection: 'row', alignItems: 'center', height: 27 }, pin]}>
          <Pressable hitSlop={12} onPress={back} accessibilityLabel="뒤로"><Text style={st.arrow}>←</Text></Pressable>
          <Pressable onPress={() => reset({ name: 'calendar' })} style={{ marginLeft: 18 }} accessibilityLabel="달력으로"><MintClover size={24} /></Pressable>
        </View>
        <View style={[st.dayNav, figShadow.soft]}>
          <Pressable hitSlop={10} onPress={() => go(addDays(date, -1))} accessibilityLabel="어제"><Text style={st.navArrow}>←</Text></Pressable>
          <Text style={{ fontFamily: F.suitSB, fontSize: 12, letterSpacing: 1.2, color: '#111' }}>DAY</Text>
          <Pressable hitSlop={10} onPress={() => go(addDays(date, 1))} accessibilityLabel="내일"><Text style={st.navArrow}>→</Text></Pressable>
        </View>
        <View style={{ height: 21, marginTop: 26, flexDirection: 'row', alignItems: 'center' }}>
          {danger || tight ? <>{danger ? <DangerStar8 size={15} /> : <TightStar4 size={14} />}<Text style={{ fontFamily: F.suitB, fontSize: 15, letterSpacing: -0.15, color: danger ? colors.magenta : '#111', marginLeft: 7 }}>{danger ? '위험' : '빠듯'}</Text></> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 28 }}>
          <Text style={{ fontFamily: F.p, fontSize: 67, lineHeight: 77, letterSpacing: -2.7, color: '#111' }}>{dotDate(date)}</Text>
          <Text style={{ fontFamily: F.dreamL, fontSize: 20, letterSpacing: -0.2, color: '#111', marginLeft: 17, marginBottom: 6 }}>{WD[i.wd]}요일</Text>
        </View>
        <HLine mt={13} />
        {main ? (
          <View style={{ flexDirection: 'row', marginTop: 24 }}>
            <View style={{ width: 177 }}>
              <Text style={{ fontFamily: F.suitM, fontSize: 28, lineHeight: 38, letterSpacing: -0.8, color: main.risk === 'danger' ? colors.magenta : '#111' }}>{fmtH(main.remaining)}h</Text>
              <Text style={{ fontFamily: F.suit, fontSize: 14, color: '#111' }}>쓸 수 있는 시간</Text>
            </View>
            <View>
              <Text style={{ fontFamily: F.suitM, fontSize: 28, lineHeight: 38, letterSpacing: -0.8, color: '#111' }}>{fmtH(main.needed)}h</Text>
              <Text style={{ fontFamily: F.suit, fontSize: 14, color: '#111' }}>필요한 시간</Text>
            </View>
          </View>
        ) : null}
        <View style={{ marginTop: 28, gap: 8, marginHorizontal: -4 }}>
          {pastList.length ? (
            <Pressable onPress={() => setOpen(!open)} style={[st.pastFold, { boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 2px 6px rgba(0,0,0,0.16)' } as any]}>
              <Text style={{ flex: 1, fontFamily: F.suit, fontSize: 14, color: '#000' }}>✓  지난 일정 {pastList.length}개</Text>
              <Text style={{ fontFamily: F.suit, fontSize: 14, color: '#000' }}>{open ? '⌃' : '⌄'}</Text>
            </Pressable>
          ) : null}
          {shown.map(e => {
            const isDangerTask = e.kind === 'assignment' && danger?.task.id === e.id;
            const red = isDangerTask;
            const fg = red ? '#fff' : '#111';
            const sub = e.kind === 'class' ? `강의${e.place ? ' · ' + e.place : ''} · ${timeOf(e.start!)}–${timeOf(e.end!)}` : e.kind === 'assignment' ? '마감' : e.start && e.end ? `${timeOf(e.start)}–${timeOf(e.end)}${e.importance === 'flexible' ? '' : ' · 고정'}` : '하루 종일';
            const tag = isDangerTask ? `−${fmtH(danger!.needed - danger!.remaining)}h` : e.kind === 'class' ? '강의' : kindTag(e);
            return (
              <Pressable key={e.id} onPress={() => navigate({ name: 'detail', id: e.id })} style={[st.dayRow, figShadow.row, { backgroundColor: red ? colors.magenta : '#FBFBFB' }, pastList.length && !open ? null : null]}>
                <Text style={{ width: 68, fontFamily: F.suitM, fontSize: 14, color: fg }}>{at(e)}</Text>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: F.suit, fontSize: 16, lineHeight: 25, letterSpacing: -0.16, color: fg }}>{e.title}{e.kind === 'assignment' ? ' 마감' : ''}</Text>
                  <Text numberOfLines={1} style={{ fontFamily: red ? F.suit : F.suitM, fontSize: 14, lineHeight: 20, color: fg }}>{sub}</Text>
                </View>
                <Text style={{ fontFamily: red ? F.suitSB : F.suitB, fontSize: 15, letterSpacing: -0.15, color: fg }}>{tag}</Text>
              </Pressable>
            );
          })}
          {!list.length ? <Text style={{ fontFamily: F.suitL, fontSize: 15, color: '#000', textAlign: 'center', marginTop: 20 }}>이 날은 비어 있어요</Text> : null}
        </View>
      </ScrollView>
      <View style={{ position: 'absolute', left: 28, right: 28, bottom: 34 }}>
        {danger ? (
          <Pressable onPress={() => reviewDanger(danger.task.id)} style={[st.blackBtn, figShadow.soft]}><Text style={{ fontFamily: F.dreamM, fontSize: 15, color: '#fff' }}>대안 보기</Text></Pressable>
        ) : (
          <Pressable onPress={() => navigate({ name: 'add', date })} style={[st.blackBtn, figShadow.soft]}><Text style={{ fontFamily: F.dreamM, fontSize: 15, color: '#fff' }}>이 날에 일정 추가</Text></Pressable>
        )}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  arrow: { fontFamily: fonts.semibold, fontSize: 19, letterSpacing: -0.19, color: '#111', lineHeight: 27 },
  navArrow: { fontFamily: fonts.semibold, fontSize: 14, color: '#111' },
  dot25: { position: 'absolute', left: 6, top: 4, width: 25, height: 25, borderRadius: 12.5 },
  stat: { width: 105, height: 74, borderRadius: 18, backgroundColor: '#fff', paddingLeft: 15, paddingTop: 9 },
  upcoming: { marginTop: 28, borderRadius: 15, backgroundColor: colors.mint, paddingHorizontal: 18, paddingTop: 19, paddingBottom: 30 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 445, backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  addBar: { height: 50, borderRadius: 27, backgroundColor: colors.mint, flexDirection: 'row', alignItems: 'center', paddingLeft: 25, paddingRight: 15, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  dialCard: { width: 164, height: 65, borderRadius: 16, backgroundColor: '#FAFAFE', justifyContent: 'center', shadowColor: '#1A1A33', shadowOpacity: 0.05, shadowRadius: 5, shadowOffset: { width: 0, height: 10 } },
  thisMonth: { alignSelf: 'center', marginTop: 56, width: 243, height: 40, borderRadius: 20, backgroundColor: '#FBFBFB', alignItems: 'center', justifyContent: 'center', borderWidth: 0.7, borderColor: 'rgba(17,17,17,0.07)' },
  altBtn: { width: 85, height: 32, borderRadius: 14.5, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  todayCard: { marginTop: 42, borderRadius: 25, backgroundColor: colors.mint, paddingTop: 19, paddingBottom: 24, paddingHorizontal: 14, gap: 5, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  todayRow: { height: 39, borderRadius: 100, flexDirection: 'row', alignItems: 'center', paddingLeft: 17, paddingRight: 20 },
  emptyBtn: { marginTop: 48, width: 243, height: 40, borderRadius: 20, backgroundColor: '#FBFBFB', alignItems: 'center', justifyContent: 'center', borderWidth: 0.7, borderColor: 'rgba(17,17,17,0.07)' },
  dayNav: { marginTop: 21, height: 29, borderRadius: 14.5, backgroundColor: '#FBFBFB', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  pastFold: { height: 43, borderRadius: 999, backgroundColor: '#FFC7E7', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 21, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  dayRow: { height: 75, borderRadius: 20, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20 },
  blackBtn: { height: 55, borderRadius: 27.5, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)' },
});

// ───────── 마감 목록 페이지 (위험 · 마감 · 빠듯) — 달력 아래 숫자 카드를 누르면 열려요 ─────────
// 피그마에 없던 화면이라 기존 UI(머리글 · 알약 탭 · 하루 화면 카드)로 맞췄어요
export function RiskListScreen({ tab: tab0, ym }: { tab: 'danger' | 'all' | 'tight'; ym: string }) {
  const { statuses: all, today, navigate, reviewDanger } = useApp();
  const [tab, setTab] = useState(tab0);
  const month = all.filter(s => s.task.deadline!.slice(0, 7) === ym).sort((a, b) => toHours(a.task.deadline!) - toHours(b.task.deadline!));
  const pickOf = (k: typeof tab) => (k === 'all' ? month : month.filter(s => s.risk === k));
  const list = pickOf(tab);
  const TITLE = { danger: '위험한 마감', all: '모든 마감', tight: '빠듯한 마감' } as const;
  const tagOf = (r: string) => (r === 'danger' ? '위험' : r === 'tight' ? '빠듯' : '안정');
  const EMPTY = { danger: '이번 달은 위험한 마감이 없어요', all: '이번 달은 마감이 없어요', tight: '이번 달은 빠듯한 마감이 없어요' } as const;
  const CARD = { borderRadius: 20, paddingHorizontal: 20, paddingVertical: 17, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 3px 6px rgba(0,0,0,0.16)' } as any;
  return (
    <Screen scroll>
      <TopBar />
      <Text style={{ fontFamily: F.suit, fontSize: 14, lineHeight: 17, letterSpacing: 1.12, color: '#000', marginLeft: 1 }}>DEADLINES</Text>
      <Text style={{ fontFamily: fonts.title, fontSize: 35, lineHeight: 42, color: '#000', marginTop: 6, marginLeft: -2 }}>{TITLE[tab]}</Text>
      <Text style={{ fontFamily: fonts.light, fontSize: 14, lineHeight: 17, color: '#000', marginTop: 15 }}>{Number(ym.slice(5, 7))}월 마감 · {list.length}개</Text>
      <View style={{ flexDirection: 'row', gap: 9, marginTop: 18 }}>
        {(['danger', 'all', 'tight'] as const).map(k => <Pill key={k} label={`${k === 'danger' ? '위험' : k === 'all' ? '마감' : '빠듯'} ${pickOf(k).length}`} selected={tab === k} onPress={() => setTab(k)} />)}
      </View>
      <View style={{ marginTop: 24, gap: 8, marginHorizontal: -4 }}>
        {list.length ? list.map(s => {
          const red = s.risk === 'danger'; const fg = red ? '#fff' : '#111';
          const short = s.needed - s.remaining; const dd = Math.round((toHours(dateOf(s.task.deadline!) + 'T00:00') - toHours(today + 'T00:00')) / 24);
          return (
            <Pressable key={s.task.id} onPress={() => navigate({ name: 'detail', id: s.task.id })} style={[CARD, { backgroundColor: red ? colors.magenta : '#FBFBFB' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ width: 52, fontFamily: F.suitM, fontSize: 14, color: fg }}>{dotDate(s.task.deadline!)}</Text>
                <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.suit, fontSize: 16, lineHeight: 25, letterSpacing: -0.16, color: fg }}>{s.task.title}</Text>
                {tab === 'all' ? <Text style={{ fontFamily: F.suitSB, fontSize: 13, color: fg, marginRight: 10, opacity: 0.8 }}>{tagOf(s.risk)}</Text> : null}
                <Text style={{ fontFamily: F.suitSB, fontSize: 15, letterSpacing: -0.15, color: fg }}>{short > 0.05 ? `−${fmtH(short)}h` : dd <= 0 ? 'D-day' : `D-${dd}`}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, marginLeft: 52 }}>
                <Text style={{ flex: 1, fontFamily: F.suit, fontSize: 14, lineHeight: 20, color: fg, opacity: 0.85 }}>필요한 시간 {fmtH(s.needed)}h · 쓸 수 있는 시간 {fmtH(Math.max(0, s.remaining))}h</Text>
              </View>
              {red ? (
                <Pressable onPress={() => reviewDanger(s.task.id)} style={{ alignSelf: 'flex-end', marginTop: 10, height: 29, paddingHorizontal: 12, borderRadius: 14.5, backgroundColor: '#FBFBFB', alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any}>
                  <Text style={{ fontFamily: F.suitM, fontSize: 14, color: '#111' }}>대안 보기</Text>
                </Pressable>
              ) : null}
            </Pressable>
          );
        }) : <Text style={{ fontFamily: fonts.light, fontSize: 14, color: 'rgba(0,0,0,0.5)', marginLeft: 4 }}>{EMPTY[tab]}</Text>}
      </View>
    </Screen>
  );
}
