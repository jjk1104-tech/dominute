// G 목표: 기간별 목표 + 새 목표 시트
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomTab } from '../components/BottomTab';
import { Button, FieldLabel, Pill, Sheet, Slider } from '../components/ui';
import { colors, fonts, shadow, type } from '../theme';
import { newId, useApp } from '../state/AppState';
import type { GoalPeriod } from '../data/types';
import { addDays, dotDate } from '../lib/time';
import { fmtH, weekFreeHours } from '../lib/chain';

const PERIOD: Record<GoalPeriod, string> = { week: '이번 주', month: '이번 달', vacation: '방학', year: '올해' };
const FILTERS: { k: 'all' | GoalPeriod; label: string }[] = [{ k: 'all', label: '전체' }, { k: 'week', label: '주' }, { k: 'month', label: '월' }, { k: 'vacation', label: '방학' }, { k: 'year', label: '년' }];

export function GoalsScreen() {
  const { goals, setGoals, events, settings, now, pace, today } = useApp();
  const [f, setF] = useState<'all' | GoalPeriod>('all');
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ title: '', period: 'month' as GoalPeriod, months: 3, hours: 40 });
  const free = weekFreeHours(events, settings, now, pace);
  const list = goals.filter(g => f === 'all' || g.period === f);
  const save = () => {
    if (!draft.title.trim()) return;
    const days = { week: 7, month: 30, vacation: draft.months * 30, year: 365 }[draft.period];
    setGoals([...goals, { id: newId(), title: draft.title.trim(), period: draft.period, targetHours: draft.hours, doneHours: 0, until: addDays(today, days) }]);
    setOpen(false); setDraft({ title: '', period: 'month', months: 3, hours: 40 });
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 28, paddingBottom: 130 }}>
        <Text style={[type.label, { marginTop: 40 }]}>GOALS</Text>
        <Text style={type.heroRegular}>목표</Text>
        <Text style={[type.caption, { marginBottom: 18 }]}>빈 시간에 꼭 넣고 싶은 일을 고를 수 있어요</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 18 }}>
          {FILTERS.map(x => <Pill key={x.k} small selected={f === x.k} label={`${x.label}${x.k === 'all' ? ` ${goals.length}` : goals.some(g => g.period === x.k) ? ` ${goals.filter(g => g.period === x.k).length}` : ''}`} onPress={() => setF(x.k)} />)}
        </View>
        <View style={st.cardWrap}>
          {list.length ? list.map((g, i) => {
            const pct = Math.min(1, g.doneHours / g.targetHours);
            const left = g.targetHours - g.doneHours;
            return (
              <View key={g.id} style={[{ paddingVertical: 16 }, i ? { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.gray2 } : null]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={[st.tag, g.period !== 'week' && { backgroundColor: colors.mint }]}><Text style={{ fontFamily: fonts.medium, fontSize: 11, color: g.period === 'week' ? colors.mint : colors.black }}>{g.period === 'vacation' ? `${Math.round((new Date(g.until ?? today).getTime() - new Date(today).getTime()) / 2592e6) || 3}개월` : PERIOD[g.period]}</Text></View>
                  <Text style={[type.title, { flex: 1, fontSize: 17 }]}>{g.title}</Text>
                  <Text style={[type.small, { color: colors.blue }]}>{fmtH(g.doneHours)} / {fmtH(g.targetHours)}h</Text>
                </View>
                <View style={st.bar}><View style={[st.fill, { width: `${pct * 100}%` }]} /></View>
                <Text style={type.tiny}>남은 {g.until ? `${Math.max(0, Math.round((new Date(g.until).getTime() - new Date(today).getTime()) / 864e5))}일` : ''} 동안 {fmtH(left)}시간{g.period === 'week' ? ` · 이번 주 빈 시간 ${fmtH(free)}시간` : ''}{g.until ? ` · ${dotDate(g.until)}까지` : ''}</Text>
              </View>
            );
          }) : <Text style={[type.small, { paddingVertical: 20, textAlign: 'center' }]}>아직 목표가 없어요</Text>}
        </View>
        <Button kind="secondary" label="+ 목표 추가" onPress={() => setOpen(true)} style={{ marginTop: 18 }} />
      </ScrollView>
      <BottomTab active="goals" />
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Text style={[type.hero, { fontSize: 26, marginBottom: 16 }]}>새 목표</Text>
        <FieldLabel>목표 이름</FieldLabel>
        <TextInput value={draft.title} onChangeText={t => setDraft({ ...draft, title: t })} placeholder="예: 포트폴리오" style={st.input} />
        <Text style={[type.caption, { color: colors.black, marginTop: 18, marginBottom: 8 }]}>기간</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>{([['week', '일주일'], ['month', '한 달'], ['vacation', '방학'], ['year', '1년']] as [GoalPeriod, string][]).map(([k, l]) => <Pill key={k} small selected={draft.period === k} label={l} onPress={() => setDraft({ ...draft, period: k })} />)}</View>
        {draft.period === 'vacation' ? <View style={{ marginTop: 16 }}>
          <View style={{ flexDirection: 'row' }}><Text style={[type.caption, { flex: 1, color: colors.black }]}>몇 달 동안</Text><Text style={type.small}>{draft.months}개월</Text></View>
          <Slider value={draft.months} min={1} max={6} step={1} onChange={v => setDraft({ ...draft, months: v })} />
        </View> : null}
        <View style={{ marginTop: 12, marginBottom: 20 }}>
          <View style={{ flexDirection: 'row' }}><Text style={[type.caption, { flex: 1, color: colors.black }]}>목표 시간</Text><Text style={type.small}>{draft.hours}시간</Text></View>
          <Slider value={draft.hours} min={1} max={200} step={1} onChange={v => setDraft({ ...draft, hours: v })} />
        </View>
        <Button label="저장" onPress={save} />
      </Sheet>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  cardWrap: { backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 18, ...shadow },
  tag: { backgroundColor: colors.black, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  bar: { height: 6, borderRadius: 3, backgroundColor: '#E4E3DF', marginTop: 12, marginBottom: 8, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.blue, borderRadius: 3 },
  input: { borderBottomWidth: 1, borderBottomColor: colors.black, fontFamily: fonts.medium, fontSize: 17, paddingVertical: 6 },
});
