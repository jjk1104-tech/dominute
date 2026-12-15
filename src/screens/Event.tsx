// F 일정 상세 · 완료 기록
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Divider, Pill, Row, Screen, Sheet, Slider, TextLink, TopBar } from '../components/ui';
import { MintClover, SH, TightStar4 } from '../components/fig';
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
  return (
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
          <MintClover size={25} /><View style={{ marginLeft: 3 }}><TightStar4 size={24} /></View><View style={{ width: 23, height: 23, borderRadius: 11.5, backgroundColor: colors.magenta, marginLeft: 9 }} />
        </View>
        {later.map(l => (
          <Pressable key={l.task.id} onPress={() => navigate({ name: 'detail', id: l.task.id })} style={st.linked}>
            <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: '#fff', width: 68 }}>{dotDate(l.task.deadline!)}</Text>
            <View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, color: '#fff' }}>{l.task.title}</Text><Text style={{ fontFamily: fonts.regular, fontSize: 14, color: '#fff' }}>과제</Text></View>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: '#fff' }}>{fmtH(l.needed)}h</Text>
          </Pressable>
        ))}
      </View> : null}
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
      <Text style={{ fontFamily: fonts.title, fontSize: 35, lineHeight: 47, color: '#111', marginTop: 20 }}>{ev.title}{'\n'}완료했어요</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 2, marginTop: 22 }}>{types.map((d, i) => <DominoArt key={d} type={d} width={56} id={`dn${i}`} />)}</View>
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
