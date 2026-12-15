// F 일정 상세 · 완료 기록
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Divider, Pill, Row, Screen, Sheet, Slider, TextLink, TopBar } from '../components/ui';
import { DangerStar, TightStar } from '../components/icons';
import { DominoArt, DominoType } from '../components/Domino';
import { colors, fonts, shadow, type } from '../theme';
import { useApp } from '../state/AppState';
import { fmtH, paceFor, toHours } from '../lib/chain';
import { dateOf, dotDate, timeOf, wdKo } from '../lib/time';

export function DetailScreen({ id }: { id: string }) {
  const { events, statuses, navigate, back, deleteEvent, showToast, updateEvent } = useApp();
  const [confirm, setConfirm] = useState(false);
  const ev = events.find(e => e.id === id);
  if (!ev) return <Screen><TopBar /><Text style={type.title}>일정을 찾을 수 없어요</Text></Screen>;
  const s = statuses.find(x => x.task.id === id); const isTask = ev.kind === 'assignment';
  const later = statuses.filter(x => x.task.id !== id && s && toHours(x.task.deadline!) > toHours(s.task.deadline!)).slice(0, 1);
  const badge = s?.risk === 'danger' ? '위험' : s?.risk === 'tight' ? '빠듯' : '괜찮음';
  return (
    <Screen scroll footer={isTask && !ev.done ? <Button label="완료했어요" onPress={() => navigate({ name: 'done', id })} /> : <TextLink label="일정 삭제" color={colors.magenta} onPress={() => setConfirm(true)} />}>
      <TopBar />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
        <Text style={[type.hero, { fontSize: 28, flex: 1 }]}>{ev.title}</Text>
        {isTask ? <View style={[st.badge, s?.risk === 'danger' && { backgroundColor: colors.magenta }]}><Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: s?.risk === 'danger' ? colors.white : colors.mint }}>{badge}</Text></View> : null}
      </View>
      <Divider />
      {isTask ? <>
        <Row label="마감" value={`${dotDate(ev.deadline!)} (${wdKo(ev.deadline!)}) ${timeOf(ev.deadline!)}`} /><Divider style={{ opacity: 0.2 }} />
        <Row label="필요한 시간" value={s ? `${fmtH(s.needed)}시간 · 약 ${fmtH(Math.max(0, s.remaining))}시간 남음` : `${ev.estimate}시간`} /><Divider style={{ opacity: 0.2 }} />
        <Row label="중요도" value={ev.importance === 'must' ? '꼭' : '옮길 수 있음'} onPress={() => updateEvent({ ...ev, importance: ev.importance === 'must' ? 'flexible' : 'must' })} />
      </> : <>
        <Row label="날짜" value={ev.allDay ? `${dotDate(ev.date!)} 하루 종일` : `${dotDate(ev.start!)} (${wdKo(ev.start!)}) ${timeOf(ev.start!)}–${timeOf(ev.end!)}`} /><Divider style={{ opacity: 0.2 }} />
        {ev.place ? <><Row label="장소" value={ev.place} /><Divider style={{ opacity: 0.2 }} /></> : null}
        <Row label="중요도" value={ev.importance === 'must' ? '꼭' : '옮길 수 있음'} onPress={() => updateEvent({ ...ev, importance: ev.importance === 'must' ? 'flexible' : 'must' })} />
      </>}
      <Divider />
      {later.length ? <View style={{ marginTop: 30 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
          <Text style={[type.small, { fontFamily: fonts.medium }]}>이 일정이 연쇄에 영향을 받아요</Text>
          <DangerStar size={11} /><TightStar size={11} />
        </View>
        {later.map(l => (
          <Pressable key={l.task.id} onPress={() => navigate({ name: 'detail', id: l.task.id })} style={st.linked}>
            <Text style={[type.small, { color: colors.white, fontFamily: fonts.num, width: 54 }]}>{dotDate(l.task.deadline!)}</Text>
            <View style={{ flex: 1 }}><Text style={[type.bodyMedium, { color: colors.white }]}>{l.task.title}</Text><Text style={[type.tiny, { color: 'rgba(255,255,255,0.8)' }]}>과제</Text></View>
            <Text style={[type.small, { color: colors.white }]}>{fmtH(l.needed)}h</Text>
          </Pressable>
        ))}
      </View> : null}
      {isTask ? <TextLink label="일정 삭제" color={colors.gray} onPress={() => setConfirm(true)} style={{ marginTop: 26 }} /> : null}
      <Sheet visible={confirm} onClose={() => setConfirm(false)}>
        <Text style={type.title}>{ev.title}을(를) 삭제할까요?</Text>
        <Text style={[type.caption, { marginTop: 6, marginBottom: 20 }]}>삭제하면 남은 시간을 다시 계산해요.</Text>
        <Button label="삭제" onPress={() => { setConfirm(false); deleteEvent(id); back(); showToast({ message: '삭제했어요' }); }} />
        <TextLink label="취소" onPress={() => setConfirm(false)} style={{ marginTop: 8 }} />
      </Sheet>
    </Screen>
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
      <Text style={[type.hero, { marginBottom: 18 }]}>{ev.title}{'\n'}완료했어요</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 22 }}>{types.map((d, i) => <DominoArt key={d} type={d} width={52} id={`dn${i}`} />)}</View>
      <Text style={[type.body, { textAlign: 'center', marginBottom: 16 }]}>예상보다 오래 걸렸나요?</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 26 }}>
        {([['no', '아니요'], ['little', '조금'], ['lot', '많이']] as const).map(([k, l]) => <Pill key={k} label={l} selected={how === k} onPress={() => pick(k)} style={{ paddingHorizontal: 22, paddingVertical: 10 }} />)}
      </View>
      {how !== 'no' ? <View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline' }}><Text style={[type.caption, { flex: 1, color: colors.black }]}>실제 걸린 시간</Text><Text style={{ fontFamily: fonts.semibold, fontSize: 20 }}>{fmtH(actual)}시간</Text></View>
        <Slider value={actual} min={est * 0.5} max={est * 3} onChange={setActual} />
        <View style={{ flexDirection: 'row' }}><Text style={[type.tiny, { flex: 1 }]}>빨리 끝남</Text><Text style={type.tiny}>오래 걸림</Text></View>
      </View> : null}
      <Text style={[type.caption, { marginTop: 20, color: colors.black }]}>{ev.taskType ?? '과제'} 기록이 {count}개 쌓였어요.{'\n'}{count >= 3 ? `앞으로 ${ev.taskType}는 예상 시간 ×${(Math.round(((paceFor(ev.taskType, pace) * (count - 1) + ratio) / count) * 10) / 10).toFixed(1)}로 계산할게요.` : '3개가 쌓이면 다음 예상 시간에 반영돼요.'}</Text>
      <TextLink label="건너뛰기" onPress={() => save(true)} style={{ marginTop: 18 }} color={colors.gray} />
    </Screen>
  );
}

const st = StyleSheet.create({
  badge: { backgroundColor: colors.black, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  linked: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.blue, borderRadius: 14, padding: 16, ...shadow },
});
