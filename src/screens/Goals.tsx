// G 목표: 기간별 목표 + 새 목표 시트
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomTab } from '../components/BottomTab';
import { Button, FieldLabel, Pill, Sheet, Slider , useTopInset } from '../components/ui';
import { colors, fonts, shadow, type } from '../theme';
import { newId, useApp } from '../state/AppState';
import type { GoalPeriod } from '../data/types';
import { addDays, dotDate } from '../lib/time';
import { fmtH, weekFreeHours } from '../lib/chain';

const PERIOD: Record<GoalPeriod, string> = { week: '이번 주', month: '이번 달', vacation: '몇 달', year: '올해' };
const FILTERS: { k: 'all' | GoalPeriod; label: string }[] = [{ k: 'all', label: '전체' }, { k: 'week', label: '주' }, { k: 'month', label: '월' }, { k: 'vacation', label: '몇 달' }, { k: 'year', label: '년' }];

export function GoalsScreen() {
  const { goals, setGoals, events, settings, now, pace, today } = useApp();
  const [f, setF] = useState<'all' | GoalPeriod>('all');
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ title: '', period: 'vacation' as GoalPeriod, months: 3, hours: 40 });
  const free = weekFreeHours(events, settings, now, pace);
  const list = goals.filter(g => f === 'all' || g.period === f);
  const save = () => {
    if (!draft.title.trim()) return;
    const days = { week: 7, month: 30, vacation: draft.months * 30, year: 365 }[draft.period];
    setGoals([...goals, { id: newId(), title: draft.title.trim(), period: draft.period, targetHours: draft.hours, doneHours: 0, until: addDays(today, days) }]);
    setOpen(false); setDraft({ title: '', period: 'month', months: 3, hours: 40 });
  };
  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 28, paddingTop: useTopInset(), paddingBottom: 130 }}>
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, letterSpacing: 1.1, color: '#000', marginLeft: 1 }}>GOALS</Text>
        <Text style={{ fontFamily: fonts.titleRegular, fontSize: 42.4, lineHeight: 51, color: '#000', marginTop: 8, marginLeft: 1 }}>목표</Text>
        <Text style={{ fontFamily: fonts.light, fontSize: 14, color: 'rgba(0,0,0,0.5)', marginTop: 6, marginLeft: 1 }}>옆으로 밀거나 꾹 누르면 바로 고칠 수 있어요</Text>
        <View style={{ flexDirection: 'row', gap: 9, marginTop: 37, marginBottom: 20, marginLeft: 1 }}>
          {FILTERS.map(x => <Pill key={x.k} selected={f === x.k} label={`${x.label}${x.k === 'all' ? ` ${goals.length}` : goals.some(g => g.period === x.k) ? ` ${goals.filter(g => g.period === x.k).length}` : ''}`} onPress={() => setF(x.k)} />)}
        </View>
        <View style={st.cardWrap}>
          {list.length ? list.map((g, i) => {
            const pct = Math.min(1, g.doneHours / g.targetHours);
            const left = g.targetHours - g.doneHours;
            return (
              <View key={g.id} style={{ paddingTop: i ? 26 : 0 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 21 }}>
                  <View style={[st.tag, g.period !== 'week' && { backgroundColor: colors.mint }]}><Text style={{ fontFamily: fonts.medium, fontSize: 14, color: g.period === 'week' ? '#fff' : '#111' }}>{g.period === 'vacation' ? `${Math.round((new Date(g.until ?? today).getTime() - new Date(today).getTime()) / 2592e6) || 3}개월` : PERIOD[g.period]}</Text></View>
                  <Text style={{ flex: 1, fontFamily: fonts.numMedium, fontSize: 20, color: '#000' }}>{g.title}</Text>
                  <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: g.period === 'week' ? colors.blue : colors.mint }}>{fmtH(g.doneHours)} / {fmtH(g.targetHours)}h</Text>
                </View>
                <View style={st.bar}><View style={[st.fill, { width: `${pct * 100}%` }]} /></View>
                <Text style={{ fontFamily: fonts.light, fontSize: 13, color: 'rgba(0,0,0,0.6)' }}>남은 {g.until ? `${Math.max(0, Math.round((new Date(g.until).getTime() - new Date(today).getTime()) / 864e5))}일` : ''} 동안 {fmtH(left)}시간{g.period === 'week' ? ` · 이번 주 빈 시간 ${fmtH(free)}시간` : ''}{g.until ? ` · ${dotDate(g.until)}까지` : ''}</Text>
              </View>
            );
          }) : <Text style={[type.small, { paddingVertical: 20, textAlign: 'center' }]}>아직 목표가 없어요</Text>}
        </View>
        <Button kind="secondary" label="+  목표 추가" onPress={() => setOpen(true)} style={{ marginTop: 23 }} />
      </ScrollView>
      <BottomTab active="goals" />
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Text style={{ fontFamily: fonts.num, fontSize: 35, lineHeight: 41, color: '#000', marginTop: 10, marginBottom: 24 }}>새 목표</Text>
        <FieldLabel>목표 이름</FieldLabel>
        <TextInput value={draft.title} onChangeText={t => setDraft({ ...draft, title: t })} placeholder="예: 포트폴리오" placeholderTextColor="rgba(0,0,0,0.35)" style={st.input} />
        <Text style={{ fontFamily: fonts.light, fontSize: 14, color: '#000', marginTop: 18, marginBottom: 8 }}>기간</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>{([['week', '일주일'], ['month', '한 달'], ['vacation', '몇 달'], ['year', '1년']] as [GoalPeriod, string][]).map(([k, l]) => <Pill key={k} selected={draft.period === k} label={l} onPress={() => setDraft({ ...draft, period: k })} />)}</View>
        {draft.period === 'vacation' ? <View style={{ marginTop: 32 }}>
          <View style={{ flexDirection: 'row' }}><Text style={{ flex: 1, fontFamily: fonts.light, fontSize: 14, color: '#000' }}>몇 달 동안</Text><Text style={{ fontFamily: fonts.medium, fontSize: 15, color: '#000' }}>{draft.months}개월</Text></View>
          <Slider value={draft.months} min={1} max={6} step={1} onChange={v => setDraft({ ...draft, months: v })} />
        </View> : null}
        <View style={{ marginTop: 24, marginBottom: 34 }}>
          <View style={{ flexDirection: 'row' }}><Text style={{ flex: 1, fontFamily: fonts.light, fontSize: 14, color: '#000' }}>채울 시간</Text><Text style={{ fontFamily: fonts.medium, fontSize: 15, color: '#000' }}>{draft.hours}시간</Text></View>
          <Slider value={draft.hours} min={1} max={200} step={1} onChange={v => setDraft({ ...draft, hours: v })} />
        </View>
        <Button label="저장" onPress={save} />
      </Sheet>
    </View>
  );
}

const st = StyleSheet.create({
  cardWrap: { backgroundColor: '#FBFBFB', borderRadius: 25, paddingHorizontal: 17, paddingTop: 42, paddingBottom: 40, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any,
  tag: { height: 27, backgroundColor: colors.blue, borderRadius: 86, paddingHorizontal: 10, justifyContent: 'center', borderWidth: 0.9, borderColor: 'rgba(17,17,17,0.07)' },
  bar: { height: 10, borderRadius: 999, backgroundColor: 'rgba(17,17,17,0.06)', marginTop: 13, marginBottom: 9, overflow: 'hidden' },
  fill: { height: 10, backgroundColor: colors.blue },
  input: { borderBottomWidth: 1, borderBottomColor: colors.black, fontFamily: fonts.medium, fontSize: 17, paddingVertical: 6 },
});
