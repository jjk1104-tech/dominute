// C 달력: 한 달 · 주간 · 1년 보기 + 보기 다이얼 메뉴 / 하루 화면 (빈 날 포함)
import React, { useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomTab } from '../components/BottomTab';
import { Button, Card, Divider } from '../components/ui';
import { AddClover, Chevron, DangerStar, Face, Mark, TightStar } from '../components/icons';
import { DominoArt } from '../components/Domino';
import { colors, fonts, kindColor, shadow, type } from '../theme';
import { CalMode, useApp } from '../state/AppState';
import type { Risk, ScheduleEvent } from '../data/types';
import { addDays, daysInMonth, dateOf, dotDate, firstWeekday, info, mondayOf, MONTH_EN, timeOf, WD, WD_EN, wdKo, ymd } from '../lib/time';
import { fmtH, riskByDate } from '../lib/chain';

export function eventsOn(events: ScheduleEvent[], date: string) {
  return events.filter(e => !e.done && ((e.start && dateOf(e.start) === date) || (e.deadline && dateOf(e.deadline) === date) || (e.allDay && e.date === date)))
    .sort((a, b) => (a.start ?? a.deadline ?? '').localeCompare(b.start ?? b.deadline ?? ''));
}
const at = (e: ScheduleEvent) => (e.allDay ? '하루' : timeOf(e.start ?? e.deadline!));

// ───────── 보기 다이얼 (드래그하면 돌아가고, 글자가 도미노처럼 기울어요) ─────────
const MODES: { m: CalMode; label: string }[] = [{ m: 'day', label: '하루' }, { m: 'week', label: '주간 보기' }, { m: 'month', label: '한 달' }, { m: 'year', label: '1년' }];
function Dial({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { calMode, setCalMode, reset, today } = useApp();
  const start = MODES.findIndex(x => x.m === calMode);
  const pos = useRef(new Animated.Value(start)).current; const posVal = useRef(start);
  const tilt = useRef(new Animated.Value(0)).current;
  const [sel, setSel] = useState(start);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, g) => { const p = Math.max(-0.4, Math.min(3.4, posVal.current - g.dy / 70)); pos.setValue(p); tilt.setValue(Math.max(-18, Math.min(18, g.vy * 14))); },
    onPanResponderRelease: (_, g) => {
      const p = Math.max(0, Math.min(3, Math.round(posVal.current - g.dy / 70))); posVal.current = p; setSel(p);
      Animated.parallel([
        Animated.spring(pos, { toValue: p, useNativeDriver: false, friction: 6 }),
        Animated.spring(tilt, { toValue: 0, useNativeDriver: false, friction: 3, tension: 80 }),
      ]).start();
    },
  })).current;
  if (!visible) return null;
  const choose = (i: number) => {
    const m = MODES[i].m; setCalMode(m); onClose();
    if (m === 'day') reset([{ name: 'calendar' }, { name: 'day', date: today }]);
  };
  return (
    <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(245,252,251,0.86)' }]} onPress={onClose}>
      <View style={st.arc} />
      <View style={[StyleSheet.absoluteFill]} {...pan.panHandlers}>
        {MODES.map((x, i) => {
          const d = Animated.subtract(i, pos);
          const ty = Animated.multiply(d, 72);
          const tx = d.interpolate({ inputRange: [-3, 0, 3], outputRange: [80, 0, 80] });
          const op = d.interpolate({ inputRange: [-2, -1, 0, 1, 2], outputRange: [0.2, 0.6, 1, 0.6, 0.2] });
          const rot = tilt.interpolate({ inputRange: [-18, 18], outputRange: ['18deg', '-18deg'] });
          const on = sel === i;
          return (
            <Animated.View key={x.m} style={[st.dialItem, { opacity: op, transform: [{ translateY: ty }, { translateX: tx }, { rotate: rot }] }]}>
              <Pressable onPress={() => choose(i)} style={[st.dialPill, on && st.dialOn]}>
                {on ? <Face size={28} /> : <View style={st.dialDot}><View style={st.eyeS} /><View style={st.eyeS} /></View>}
                <Text style={[on ? type.subtitle : type.caption, { fontFamily: on ? fonts.semibold : fonts.regular }]}>{x.label}</Text>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
      <View style={{ position: 'absolute', bottom: 120, alignSelf: 'center' }}><Button label="이 보기로" onPress={() => choose(sel)} style={{ width: 200 }} /></View>
    </Pressable>
  );
}

// ───────── 달력 탭 ─────────
export function CalendarScreen() {
  const { calMode, today, events, statuses, navigate } = useApp();
  const t = info(today);
  const [ym, setYm] = useState({ y: t.y, m: t.m });
  const [dial, setDial] = useState(false);
  const risks = useMemo(() => riskByDate(statuses), [statuses]);
  const moveMonth = (d: number) => { let m = ym.m + d, y = ym.y; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } setYm({ y, m }); };
  const deadlines = statuses.filter(s => dateOf(s.task.deadline!) >= today).slice(0, 3);
  const count = (r: Risk) => statuses.filter(s => s.risk === r).length;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8 }}>
          <Pressable onPress={() => setDial(true)} accessibilityLabel="보기 바꾸기" hitSlop={10}><Face /></Pressable>
        </View>
        {calMode === 'year' ? <YearView y={ym.y} setY={y => setYm({ ...ym, y })} onPick={m => { setYm({ y: ym.y, m }); }} />
          : calMode === 'week' ? <WeekView />
          : <>
            <Text style={[type.small, { fontFamily: fonts.num }]}>{ym.y}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 18 }}>
              <Text style={[type.month, { flex: 1 }]}>{MONTH_EN[ym.m - 1]}</Text>
              <Pressable hitSlop={10} onPress={() => moveMonth(-1)} style={{ marginRight: 18 }}><Chevron dir="left" /></Pressable>
              <Pressable hitSlop={10} onPress={() => moveMonth(1)}><Chevron /></Pressable>
            </View>
            <MonthGrid y={ym.y} m={ym.m} risks={risks} onPick={d => navigate({ name: 'day', date: d })} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 22 }}>
              <Stat n={count('danger')} label="위험" en="Danger" color={colors.magenta} />
              <Stat n={statuses.length} label="마감" en="Deadline" />
              <Stat n={count('tight')} label="빠듯" en="Tight" />
            </View>
            {deadlines.length ? (
              <View style={[st.upcoming, deadlines.some(d => d.risk === 'danger') && { backgroundColor: colors.magenta }]}>
                <Text style={[type.caption, { color: colors.black, marginBottom: 8 }]}>다가오는 마감</Text>
                {deadlines.map((s, i) => (
                  <Pressable key={s.task.id} onPress={() => navigate({ name: 'detail', id: s.task.id })}>
                    {i ? <View style={{ height: 1, backgroundColor: 'rgba(17,17,17,0.15)' }} /> : null}
                    <View style={{ flexDirection: 'row', paddingVertical: 12, gap: 16 }}>
                      <Text style={[type.small, { fontFamily: fonts.num }]}>{dotDate(s.task.deadline!)}</Text>
                      <Text style={[type.small, { flex: 1 }]}>{s.task.title}</Text>
                      <Text style={[type.small, { color: s.risk === 'danger' ? colors.white : colors.black }]}>{s.remaining >= s.needed ? `여유 ${fmtH(s.remaining - s.needed)}h` : `-${fmtH(s.needed - s.remaining)}h`}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {!events.length ? <Card style={{ marginTop: 18, paddingVertical: 16 }}><Text style={type.small}>아직 일정이 없어요. 아래 + 로 첫 일정을 넣어 보세요.</Text></Card> : null}
          </>}
      </ScrollView>
      <BottomTab active="calendar" />
      <Dial visible={dial} onClose={() => setDial(false)} />
    </SafeAreaView>
  );
}
const Stat = ({ n, label, en, color = colors.black }: { n: number; label: string; en: string; color?: string }) => (
  <View style={st.stat}>
    <Text style={[type.num, { color }]}>{n}</Text>
    <Text style={[type.tiny, { color: colors.black }]}>{label} <Text style={type.tiny}>{en}</Text></Text>
  </View>
);

function MonthGrid({ y, m, risks, onPick }: { y: number; m: number; risks: Record<string, Risk>; onPick: (d: string) => void }) {
  const { today, events } = useApp();
  const first = firstWeekday(y, m), n = daysInMonth(y, m);
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: n }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return (
    <View>
      <View style={st.week}>{WD.map((d, i) => <Text key={d} style={[st.wd, i === 0 && { color: colors.magenta }]}>{d}</Text>)}</View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={st.week}>
          {cells.slice(r * 7, r * 7 + 7).map((d, c) => {
            if (!d) return <View key={c} style={st.cell} />;
            const date = ymd(y, m, d); const risk = risks[date]; const isToday = date === today;
            const has = eventsOn(events, date).some(e => e.kind !== 'class');
            return (
              <Pressable key={c} style={st.cell} onPress={() => onPick(date)}>
                {risk === 'danger' ? <View style={st.iconWrap}><DangerStar size={30} /><Text style={[st.num, st.onIcon]}>{d}</Text></View>
                  : risk === 'tight' ? <View style={st.iconWrap}><TightStar size={30} /><Text style={[st.num, st.onIcon]}>{d}</Text></View>
                  : <View style={[st.dayDot, isToday && { backgroundColor: colors.mint }, !isToday && has && { backgroundColor: colors.blue }]}>
                      <Text style={[st.num, (has && !isToday) && { color: colors.white }, c === 0 && !has && !isToday && { color: colors.magenta }]}>{d}</Text>
                    </View>}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function WeekView() {
  const { today, events, navigate } = useApp();
  const [mon, setMon] = useState(mondayOf(today));
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const H0 = 9, H1 = 24, rowH = 26, colW = 44;
  const i0 = info(addDays(mon, 3));
  return (
    <View>
      <Text style={[type.small, { fontFamily: fonts.num }]}>{i0.y}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
        <Text style={[type.month, { flex: 1 }]}>{MONTH_EN[i0.m - 1]}</Text>
        <Pressable hitSlop={10} onPress={() => setMon(addDays(mon, -7))} style={{ marginRight: 18 }}><Chevron dir="left" /></Pressable>
        <Pressable hitSlop={10} onPress={() => setMon(addDays(mon, 7))}><Chevron /></Pressable>
      </View>
      <View style={{ flexDirection: 'row', marginLeft: 22 }}>
        {days.map(d => <View key={d} style={{ width: colW, alignItems: 'center' }}>
          <Text style={[type.tiny, { color: colors.black }]}>{wdKo(d)}</Text>
          <View style={[st.wkDate, d === today && { backgroundColor: colors.mint }]}><Text style={[type.small, { fontFamily: fonts.num }]}>{info(d).d}</Text></View>
        </View>)}
      </View>
      <View style={{ height: (H1 - H0) * rowH, marginTop: 8 }}>
        {Array.from({ length: H1 - H0 }, (_, i) => (
          <View key={i} style={{ position: 'absolute', top: i * rowH, left: 0, right: 0, flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[type.tiny, { width: 22, color: '#7E7BC8' }]}>{H0 + i}</Text><View style={{ flex: 1, height: 1, backgroundColor: '#F0EFEC' }} />
          </View>
        ))}
        {days.flatMap((d, di) => eventsOn(events, d).filter(e => e.start && e.end).map(e => {
          const [fh, fm] = timeOf(e.start!).split(':').map(Number); const [th, tm] = timeOf(e.end!).split(':').map(Number);
          const y0 = (fh + fm / 60 - H0) * rowH, y1 = (th + tm / 60 - H0) * rowH; if (y1 <= 0) return null;
          const bg = e.kind === 'class' ? colors.blue : e.kind === 'work' ? '#D6D4CD' : (e.color ?? kindColor[e.kind]);
          return (
            <Pressable key={e.id} onPress={() => navigate({ name: 'detail', id: e.id })} style={{ position: 'absolute', left: 22 + di * colW + 2, width: colW - 4, top: Math.max(0, y0), height: Math.max(14, y1 - Math.max(0, y0)), borderRadius: 4, backgroundColor: bg, padding: 3, overflow: 'hidden' }}>
              <Text style={{ fontFamily: fonts.medium, fontSize: 9, color: bg === colors.blue || bg === colors.black ? colors.white : colors.black }} numberOfLines={3}>{e.title}</Text>
            </Pressable>
          );
        }))}
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
        {[[colors.blue, '수업'], [colors.mint, '약속'], ['#D6D4CD', '알바 · 기타'], [colors.magenta, '마감']].map(([c, l]) => (
          <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c }} /><Text style={type.tiny}>{l}</Text></View>
        ))}
      </View>
    </View>
  );
}

function YearView({ y, setY, onPick }: { y: number; setY: (y: number) => void; onPick: (m: number) => void }) {
  const { setCalMode, today } = useApp();
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
        <Text style={[type.month, { flex: 1, fontSize: 48 }]}>{y}</Text>
        <Pressable hitSlop={10} onPress={() => setY(y - 1)} style={{ marginRight: 18 }}><Chevron dir="left" /></Pressable>
        <Pressable hitSlop={10} onPress={() => setY(y + 1)}><Chevron /></Pressable>
      </View>
      <Text style={[type.caption, { marginBottom: 16 }]}>위험한 날을 한눈에 봐요</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 18 }}>
        {Array.from({ length: 12 }, (_, i) => i + 1).map(m => {
          const first = firstWeekday(y, m), n = daysInMonth(y, m);
          return (
            <Pressable key={m} style={{ width: '31%' }} onPress={() => { onPick(m); setCalMode('month'); }}>
              <Text style={[type.tiny, { color: colors.black, marginBottom: 4 }]}>{m}월</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {[...Array(first).fill(0), ...Array.from({ length: n }, (_, k) => k + 1)].map((d, k) => {
                  const isT = d && ymd(y, m, d) === today;
                  return <View key={k} style={{ width: '14.28%', alignItems: 'center', height: 12 }}>{d ? <Text style={{ fontFamily: fonts.num, fontSize: 7, color: isT ? colors.white : colors.black, backgroundColor: isT ? colors.black : undefined, borderRadius: 6, paddingHorizontal: 1 }}>{d}</Text> : null}</View>;
                })}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// ───────── 하루 화면 ─────────
export function DayScreen({ date }: { date: string }) {
  const { events, statuses, navigate, reset, back, today, pending } = useApp();
  const list = eventsOn(events, date);
  const st0 = statuses.find(s => dateOf(s.task.deadline!) === date);
  const danger = statuses.filter(s => dateOf(s.task.deadline!) === date && s.risk === 'danger');
  const riskLabel = danger.length ? 'danger' : st0?.risk === 'tight' ? 'tight' : undefined;
  const i = info(date);
  const [past, setPast] = useState(true);
  const nowT = timeOf(useApp().now);
  const shown = date === today && !past ? list.filter(e => (e.end ?? e.deadline ?? '') .slice(11) >= nowT || e.allDay) : list;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 130 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 44 }}>
          <Pressable hitSlop={12} onPress={back} style={{ marginRight: 14 }}><Chevron dir="left" size={18} /></Pressable>
          <Pressable onPress={() => reset({ name: 'calendar' })}><Mark /></Pressable>
        </View>
        <View style={st.dayNav}>
          <Pressable hitSlop={10} onPress={() => reset([{ name: 'calendar' }, { name: 'day', date: addDays(date, -1) }])}><Chevron dir="left" size={12} /></Pressable>
          <Text style={[type.tiny, { color: colors.black, letterSpacing: 1 }]}>DAY</Text>
          <Pressable hitSlop={10} onPress={() => reset([{ name: 'calendar' }, { name: 'day', date: addDays(date, 1) }])}><Chevron size={12} /></Pressable>
        </View>
        {riskLabel ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 }}>
          {riskLabel === 'danger' ? <DangerStar size={12} /> : <TightStar size={12} />}<Text style={[type.caption, { color: riskLabel === 'danger' ? colors.magenta : colors.black }]}>{riskLabel === 'danger' ? '위험' : '빠듯'}</Text>
        </View> : null}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 6 }}>
          <Text style={type.date}>{dotDate(date)}</Text><Text style={type.subtitle}>{['일', '월', '화', '수', '목', '금', '토'][i.wd]}요일</Text>
        </View>
        {!list.length ? <EmptyDay date={date} /> : <>
          {st0 ? <View style={{ flexDirection: 'row', marginTop: 8, marginBottom: 18, borderTopWidth: 1, borderColor: colors.black, paddingTop: 14 }}>
            <View style={{ flex: 1 }}><Text style={[{ fontFamily: fonts.medium, fontSize: 28, color: st0.risk === 'danger' ? colors.magenta : colors.black }]}>{fmtH(st0.remaining)}h</Text><Text style={type.caption}>쓸 수 있는 시간</Text></View>
            <View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.medium, fontSize: 28, color: colors.black }}>{fmtH(st0.needed)}h</Text><Text style={type.caption}>필요한 시간</Text></View>
          </View> : <View style={{ height: 16 }} />}
          {date === today ? <Pressable onPress={() => setPast(!past)}><Text style={[type.caption, { marginBottom: 8 }]}>{past ? '지난 일정 접기 ▴' : '지난 일정 펼치기 ▾'}</Text></Pressable> : null}
          <View style={{ gap: 10 }}>
            {shown.map(e => {
              const isDanger = danger.some(d => d.task.id === e.id);
              const tag = e.kind === 'assignment' ? (isDanger ? `-${fmtH(danger[0].needed - danger[0].remaining)}h` : '마감') : e.kind === 'class' ? '수업' : e.kind === 'work' ? '알바' : e.kind === 'appointment' ? '약속' : '기타';
              return (
                <Pressable key={e.id} onPress={() => navigate({ name: 'detail', id: e.id })} style={[st.evCard, isDanger && { backgroundColor: colors.magenta }]}>
                  <Text style={[type.small, { width: 52, fontFamily: fonts.num, color: isDanger ? colors.white : colors.black }]}>{at(e)}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[type.bodyMedium, isDanger && { color: colors.white }]}>{e.title}</Text>
                    <Text style={[type.caption, isDanger && { color: 'rgba(255,255,255,0.85)' }]}>{e.kind === 'assignment' ? '과제' : `${e.place ? e.place + ' · ' : ''}${e.start && e.end ? `${timeOf(e.start)}–${timeOf(e.end)}` : '하루 종일'}`}</Text>
                  </View>
                  <Text style={[type.small, { fontFamily: fonts.semibold, color: isDanger ? colors.white : colors.black }]}>{tag}</Text>
                </Pressable>
              );
            })}
          </View>
          {danger.length ? <Button label="마감 과제 보기" style={{ marginTop: 18 }} onPress={() => navigate({ name: 'detail', id: danger[0].task.id })} /> : null}
        </>}
        <Pressable onPress={() => navigate({ name: 'add', date })} style={st.quickAdd}>
          <Text style={[type.small, { color: colors.black, flex: 1, opacity: 0.6 }]}>이 날에 할 일 추가</Text>
          <AddClover size={30} />
        </Pressable>
        <Text style={[type.tiny, { marginTop: 8 }]}>입력 후 + 를 누르고 도미노를 먼저 확인해요</Text>
      </ScrollView>
      <BottomTab active={date === today ? 'today' : 'calendar'} />
    </SafeAreaView>
  );
}

// 빈 날: 가운데 블록이 위에서 한 번 내려와요
function EmptyDay({ date }: { date: string }) {
  const drop = useRef(new Animated.Value(-260)).current;
  React.useEffect(() => { Animated.spring(drop, { toValue: 0, useNativeDriver: false, friction: 5, tension: 60, delay: 200 } as any).start(); }, [date]);
  return (
    <View style={{ alignItems: 'center', marginTop: 46, marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14, height: 150 }}>
        <DominoArt type="clover" width={64} id="ed1" />
        <Animated.View style={{ transform: [{ translateY: drop }] }}><DominoArt type="spark" width={64} id="ed2" /></Animated.View>
        <DominoArt type="clover" width={64} id="ed3" />
      </View>
      <Text style={[type.title, { marginTop: 30 }]}>오늘은 비어 있어요</Text>
      <Text style={[type.small, { marginTop: 6 }]}>일정을 추가하면 도미노가 세워져요</Text>
    </View>
  );
}

const st = StyleSheet.create({
  week: { flexDirection: 'row' },
  wd: { flex: 1, textAlign: 'center', fontFamily: fonts.regular, fontSize: 12, color: colors.black, marginBottom: 12 },
  cell: { flex: 1, height: 52, alignItems: 'center', justifyContent: 'flex-start' },
  num: { fontFamily: fonts.num, fontSize: 14, color: colors.black },
  dayDot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  iconWrap: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  onIcon: { position: 'absolute', color: colors.white, fontSize: 12 },
  stat: { flex: 1, borderRadius: 12, backgroundColor: colors.surface, padding: 12, ...shadow },
  upcoming: { marginTop: 18, borderRadius: 16, backgroundColor: colors.mint, padding: 18 },
  arc: { position: 'absolute', right: -280, top: '18%', width: 520, height: 520, borderRadius: 260, borderWidth: 2, borderColor: colors.mint, opacity: 0.6 },
  dialItem: { position: 'absolute', right: 70, top: '44%' },
  dialPill: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  dialOn: { backgroundColor: colors.white, ...shadow },
  dialDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#C9C9C9', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 },
  eyeS: { width: 2, height: 4, borderRadius: 1, backgroundColor: '#555' },
  wkDate: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  dayNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 999, backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 6, ...shadow },
  evCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 13, paddingHorizontal: 16, paddingVertical: 14, ...shadow },
  quickAdd: { flexDirection: 'row', alignItems: 'center', marginTop: 24, backgroundColor: colors.mint, borderRadius: 999, paddingLeft: 20, paddingRight: 10, height: 52, ...shadow },
});
