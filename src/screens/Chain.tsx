// E 연쇄: 도미노 세우는 중(로딩) → 경고 시트 → 왜 부족한가요 → 대안 → 직접 조정 → 적용 완료
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Divider, Row, Rows, Screen, Slider, TextLink, TopBar, Pill } from '../components/ui';
import { DominoArt, Domino, DominoType, dominoFor } from '../components/Domino';
import { colors, fonts, radius, shadow, type } from '../theme';
import { useApp } from '../state/AppState';
import { CalendarScreen } from './Calendar';
import { breakdownFor, fmtH, fromHours, paceFor, toHours } from '../lib/chain';
import { addDays, dateOf, dotDate, shortWhen, timeOf, wdKo, eul } from '../lib/time';

// ── 도미노를 세워보는 중 (로딩: 반복) ──
export function CheckingScreen() {
  const { reset, pending } = useApp();
  const wob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(wob, { toValue: 1, duration: 320, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(wob, { toValue: -1, duration: 320, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
    ]));
    loop.start();
    const t = setTimeout(() => reset([{ name: 'calendar' }, { name: 'warning' }]), 1500);
    return () => { loop.stop(); clearTimeout(t); };
  }, []);
  const types: DominoType[] = ['clover', 'penguin', 'face', 'star'];
  return (
    <Screen>
      <TopBar showBack={false} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 34 }}>
          {types.map((d, i) => (
            <Animated.View key={d} style={{ transformOrigin: 'center bottom', transform: [{ rotate: wob.interpolate({ inputRange: [-1, 1], outputRange: [`${-4 - i}deg`, `${4 + i}deg`] }) }] }}>
              <DominoArt type={d} width={46} id={`ck${i}`} />
            </Animated.View>
          ))}
        </View>
        <Text style={type.title}>도미노를 세워보는 중이에요</Text>
        <Text style={[type.caption, { textAlign: 'center', marginTop: 8 }]}>{pending ? `${dotDate(pending.preview.main!.task.deadline!)}부터 ${wdKo(pending.preview.main!.task.deadline!)}요일까지\n일정 ${pending.preview.affected.length}개를 확인하고 있어요` : ''}</Text>
      </View>
    </Screen>
  );
}

// ── 연쇄 경고 시트 (달력 위) ──
export function WarningScreen() {
  const { pending, navigate, forceAdd, cancelPending, applyOption } = useApp();
  if (!pending) return <CalendarScreen />;
  const { event, preview, alt, options } = pending; const main = preview.main!;
  const short = Math.max(0, main.needed - main.remaining);
  const chain = [event, ...preview.affected.filter(a => a.id !== main.task.id).slice(-2), main.task];
  const hour = event.start ? Number(timeOf(event.start).slice(0, 2)) : 0;
  const noAlt = !alt.found; const sug = options.find(o => o.id === 'a2');
  return (
    <View style={{ flex: 1 }}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none"><CalendarScreen /></View>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.dim }]} />
      <SafeAreaView edges={['bottom']} style={st.sheet}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 28, paddingBottom: 10 }} showsVerticalScrollIndicator={false}>
          <View style={st.handle} />
          <Text style={type.small}>{wdKo(event.start!)}요일 {hour}시 {eul(event.title)} 추가하면</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
            <Text style={[type.big, { color: colors.magenta, fontSize: 89, lineHeight: 100 }]}>{fmtH(short)}h</Text>
            <Text style={[{ fontFamily: fonts.title, fontSize: 32, marginBottom: 14 }]}>부족해요</Text>
          </View>
          {noAlt ? <>
            <Text style={[type.hero, { fontSize: 26, lineHeight: 34, marginTop: 8 }]}>옮길 수 있는 일정으로{'\n'}부족해요</Text>
            <Text style={[type.caption, { marginTop: 8 }]}>남은 일정이 모두 '꼭' 일정이거나{'\n'}수업 · 알바처럼 고정된 일정이에요</Text>
            {sug ? <Card style={{ marginTop: 16, paddingVertical: 14, borderColor: colors.blue, borderWidth: 1 }}>
              <Text style={[type.caption, { color: colors.blue }]}>● 다음 주 같은 시간은 괜찮아요</Text>
              <Text style={[type.bodyMedium, { marginVertical: 4 }]}>약속 날짜를 바꿔보는 건 어때요?</Text>
              <Text style={type.caption}>{shortWhen(sug.moveNewTo!)} – {timeOf(event.end!)}</Text>
            </Card> : null}
          </> : (
            <View style={st.chainBox}>
              <View style={st.chainRow}>
                {chain.map((e, i) => (
                  <View key={e.id} style={{ alignItems: 'center', width: 62 }}>
                    <Domino type={dominoFor(e.kind)} width={44} from={0} tilt={i === chain.length - 1 ? 58 : 24 + i * 12} delay={400 + i * 260} duration={420} id={`w${i}`} />
                  </View>
                ))}
              </View>
              <View style={st.ground} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingTop: 8 }}>
                {chain.map((e, i) => <Text key={e.id} style={[type.tiny, { width: 62, textAlign: 'center', color: i === chain.length - 1 ? colors.magenta : colors.black }]} numberOfLines={1}>{e.kind === 'assignment' ? '마감' : e.title}</Text>)}
              </View>
            </View>
          )}
          {!noAlt ? <Text style={[type.caption, { textAlign: 'center', color: colors.black, marginTop: 4 }]}>{main.task.title} · {wdKo(main.task.deadline!)} {timeOf(main.task.deadline!)} 마감까지</Text> : null}
          <Pressable onPress={() => navigate({ name: 'reason' })} style={st.whyPill}><Text style={[type.small, { fontFamily: fonts.semibold, textDecorationLine: 'underline' }]}>왜 부족한가요?</Text></Pressable>
          {noAlt && sug ? <Button label={`${wdKo(sug.moveNewTo!)}요일 ${dotDate(sug.moveNewTo!)}로 옮기기`} onPress={() => applyOption(sug)} />
            : <Button label="대안 보기" onPress={() => navigate({ name: 'alternatives' })} />}
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 22, marginTop: 6 }}>
            <TextLink label="그래도 추가" onPress={forceAdd} /><TextLink label="취소" onPress={cancelPending} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

// ── 왜 부족한가요? ──
export function ReasonScreen() {
  const { pending, navigate, settings, pace } = useApp();
  if (!pending) return null;
  const m = pending.preview.main!; const b = m.breakdown; const p = paceFor(m.task.taskType, pace);
  const days = Math.max(1, Math.round(b.sleep / (settings.sleepThisWeek ?? settings.sleepHours)));
  const rows: [string, number][] = [
    [`잠 (${settings.sleepThisWeek ?? settings.sleepHours}시간 × ${days}일)`, b.sleep], ['밥 · 이동 · 휴식', b.buffer], ['수업', b.classes], ['알바', b.work],
    [`약속 (${pending.event.title} 포함)`, b.appointments], ['다른 과제 · 사소한 일', b.otherTasks + b.chores],
  ];
  return (
    <Screen scroll footer={<Button label="대안 보기" onPress={() => navigate({ name: 'alternatives' })} />}>
      <TopBar />
      <Text style={type.label}>WHY</Text>
      <Text style={[type.hero, { marginBottom: 6 }]}>왜 부족한가요?</Text>
      <Text style={[type.caption, { marginBottom: 18 }]}>{m.task.title} · {wdKo(m.task.deadline!)} {timeOf(m.task.deadline!)} 마감</Text>
      <View style={st.totalPill}><Text style={[type.bodyMedium, { color: colors.white, flex: 1 }]}>마감까지 남은 시간</Text><Text style={[type.bodyMedium, { color: colors.white }]}>{fmtH(b.total)}h</Text></View>
      <Card style={{ marginTop: 10 }}>
        <Rows items={rows.filter(r => r[1] > 0).map(([l, v]) => <Row key={l} label={l} value={`−${fmtH(v)}h`} />)} />
      </Card>
      <View style={{ flexDirection: 'row', marginTop: 28 }}>
        <View style={{ flex: 1 }}><Text style={[type.big, { color: colors.magenta }]}>{fmtH(m.remaining)}h</Text><Text style={type.caption}>쓸 수 있는 시간</Text></View>
        <View style={{ flex: 1 }}><Text style={type.big}>{fmtH(m.needed)}h</Text><Text style={type.caption}>필요한 시간{p !== 1 ? ` (×${p.toFixed(1)})` : ''}</Text></View>
      </View>
    </Screen>
  );
}

// ── 대안 ──
export function AlternativesScreen() {
  const { pending, applyOption, navigate } = useApp();
  const [sel, setSel] = useState(0);
  if (!pending) return null;
  const opts = pending.options; const best = opts[sel]; const m = pending.preview.main!;
  const gain = Math.round(Math.max(...opts.map(o => o.gain)));
  return (
    <Screen scroll footer={<><Button label={sel === 0 ? '추천안 적용하기' : '이 대안 적용하기'} onPress={() => best && applyOption(best)} /><TextLink label="직접 조정할게요" onPress={() => navigate({ name: 'adjust' })} color={colors.magenta} /></>}>
      <TopBar />
      <Text style={type.label}>ALTERNATIVES</Text>
      <Text style={[type.hero, { marginBottom: 6 }]}>이렇게 옮기면{'\n'}{gain}시간을 되찾아요</Text>
      <Text style={[type.caption, { marginBottom: 20 }]}>가벼운 일정부터 옮겨봤어요</Text>
      <View style={{ gap: 14 }}>
        {opts.map((o, i) => {
          const on = i === sel;
          return (
            <Pressable key={o.id} onPress={() => setSel(i)} style={[st.altCard, on && { backgroundColor: colors.blue }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
                <View style={[st.altTag, on && { backgroundColor: 'rgba(255,255,255,0.2)' }]}><Text style={[type.tiny, { color: on ? colors.white : colors.black }]}>● {i === 0 && o.recommended ? '추천' : `대안 ${i + 1}`}</Text></View>
                <Text style={[type.small, { marginLeft: 'auto', fontFamily: fonts.semibold, color: on ? colors.white : colors.blue }]}>+{fmtH(o.gain)}h</Text>
              </View>
              <Text style={[type.title, { fontSize: 17, color: on ? colors.white : colors.black }]}>{o.title}</Text>
              <Text style={[type.caption, { marginTop: 6, color: on ? 'rgba(255,255,255,0.8)' : colors.gray }]}>{o.desc || `${m.task.title} 작업 시간 확보`}</Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

// ── 직접 조정하기 ──
export function AdjustScreen() {
  const { pending, settings, now, pace, events, applyCustom, forceAdd, navigate } = useApp();
  const ev = pending?.event;
  const [len, setLen] = useState(ev?.start && ev.end ? toHours(ev.end) - toHours(ev.start) : 2);
  const [day, setDay] = useState(ev?.start ? dateOf(ev.start) : '');
  if (!pending || !ev?.start) return null;
  const m = pending.preview.main!;
  const changed = { ...ev, start: `${day}T${timeOf(ev.start)}`, end: fromHours(toHours(`${day}T${timeOf(ev.start)}`) + len) };
  const rem = breakdownFor(m.task, [...events, changed], settings, now, pace).remaining;
  const short = m.needed - rem;
  return (
    <Screen scroll footer={<><Button label={short > 0 ? '부족해도 이대로 추가' : '이대로 추가'} onPress={() => applyCustom(len, day)} /><TextLink label="원래 안으로" onPress={() => navigate({ name: 'alternatives' })} color={colors.magenta} /></>}>
      <TopBar />
      <Text style={type.label}>ADJUST</Text>
      <Text style={[type.hero, { marginBottom: 6 }]}>직접 조정하기</Text>
      <Text style={[type.caption, { marginBottom: 18 }]}>바꾸는 즉시 다시 계산해요</Text>
      <View style={[st.adjCard, short <= 0 && { backgroundColor: colors.blue }]}>
        <Text style={[{ fontFamily: fonts.numMedium, fontSize: 20, color: colors.white }]}>{short > 0 ? `${fmtH(short)}시간 부족해요` : '이제 괜찮아요'}</Text>
        <Text style={[type.caption, { color: 'rgba(255,255,255,0.9)', marginTop: 4 }]}>{m.task.title} 마감까지 쓸 수 있는 {fmtH(rem)}시간</Text>
      </View>
      <View style={{ marginTop: 22 }}>
        <View style={{ flexDirection: 'row' }}><Text style={[type.caption, { flex: 1, color: colors.black }]}>새 {ev.title} 시간</Text><Text style={type.bodyMedium}>{len}시간 · {timeOf(ev.start)} - {timeOf(fromHours(toHours(ev.start) + len))}</Text></View>
        <Slider value={len} min={0.5} max={Math.max(len, 6)} onChange={setLen} />
      </View>
      <View style={{ marginTop: 16 }}>
        <Text style={[type.caption, { color: colors.black, marginBottom: 8 }]}>날짜 바꾸기</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[0, 1, 2, 3, 7].map(n => { const d = addDays(dateOf(ev.start!), n); return <Pill key={n} small selected={d === day} label={`${wdKo(d)} ${dotDate(d)}`} onPress={() => setDay(d)} />; })}
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 20 }}><Text style={[type.caption, { flex: 1, color: colors.black }]}>{m.task.title} 필요한 시간</Text><Text style={type.bodyMedium}>{fmtH(m.needed)}시간</Text></View>
    </Screen>
  );
}

// ── 적용 완료 ──
export function AppliedScreen() {
  const { applied, reset, undoApplied, today, settings } = useApp();
  if (!applied) return null;
  const { option, task, before, after } = applied;
  const ok = after >= applied.needed * 1.5 || after >= applied.needed;
  const types: DominoType[] = ['star', 'face', 'penguin', 'clover'];
  return (
    <Screen scroll footer={<><Button label="오늘로 돌아가기" onPress={() => reset([{ name: 'calendar' }, { name: 'day', date: today }])} /><TextLink label="되돌리기" onPress={undoApplied} color={colors.magenta} /></>}>
      <TopBar showBack={false} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 18 }}>
        {types.map((d, i) => <Domino key={d} type={d} width={58} from={-60} tilt={0} delay={i * 180} duration={600} id={`ap${i}`} />)}
      </View>
      <Text style={type.label}>APPLIED</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={type.hero}>{ok ? '이제 괜찮아요' : '조금 나아졌어요'}</Text>
        <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: colors.magenta }} />
      </View>
      <Text style={[type.caption, { marginTop: 6, marginBottom: 22 }]}>{wdKo(task.deadline!)}요일 마감까지 {task.title.split(' ').slice(-1)[0]} 작업 시간을{'\n'}충분히 확보했어요</Text>
      {option.moves.map(mv => (
        <View key={mv.event.id}><Divider style={{ opacity: 0.15 }} /><View style={st.chgRow}><Text style={[type.small, { width: 70 }]}>{wdKo(mv.from)} {'>'} {wdKo(mv.to)}</Text><Text style={[type.small, { flex: 1 }]}>{mv.event.title}</Text><Text style={type.small}>이동</Text></View></View>
      ))}
      {option.sleepCut ? <View><Divider style={{ opacity: 0.15 }} /><View style={st.chgRow}><Text style={[type.small, { width: 70 }]}>이번 주</Text><Text style={[type.small, { flex: 1 }]}>수면 {(settings.sleepThisWeek ?? settings.sleepHours) + option.sleepCut}h {'>'} {settings.sleepThisWeek ?? settings.sleepHours}h</Text><Text style={type.small}>−{option.sleepCut}h</Text></View></View> : null}
      {option.moveNewTo ? <View><Divider style={{ opacity: 0.15 }} /><View style={st.chgRow}><Text style={[type.small, { width: 70 }]}>{wdKo(option.moveNewTo)} {dotDate(option.moveNewTo)}</Text><Text style={[type.small, { flex: 1 }]}>{applied.added.title}</Text><Text style={type.small}>날짜 변경</Text></View></View> : null}
      <Divider style={{ opacity: 0.15 }} />
      <View style={st.chgRow}><Text style={[type.small, { width: 70 }]}>마감까지</Text><Text style={[type.small, { flex: 1 }]}>{task.title} 작업 시간</Text><Text style={[type.small, { color: colors.blue }]}>{fmtH(before)}h {'>'} {fmtH(after)}h</Text></View>
    </Screen>
  );
}

const st = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '90%', backgroundColor: colors.white, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#D6D4CD', marginTop: 10, marginBottom: 16 },
  chainBox: { marginTop: 8, marginBottom: 8 },
  chainRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 120, paddingBottom: 2 },
  ground: { height: 1, backgroundColor: colors.black },
  whyPill: { alignSelf: 'center', backgroundColor: '#EFEFEC', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 9, marginVertical: 14 },
  totalPill: { flexDirection: 'row', backgroundColor: colors.magenta, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 10 },
  altCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 18, ...shadow },
  altTag: { borderRadius: 999, backgroundColor: '#EFEFEC', paddingHorizontal: 8, paddingVertical: 3 },
  adjCard: { backgroundColor: colors.magenta, borderRadius: 16, padding: 18 },
  chgRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
});
