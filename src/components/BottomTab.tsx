// 하단 탭 — 피그마 "Frame 126" (검정 알약 + 민트 활성 원 + 가운데 클로버 +)
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AddClover, TabIcon } from './icons';
import { colors } from '../theme';
import { useApp } from '../state/AppState';

type Tab = 'calendar' | 'today' | 'goals' | 'settings';
export function BottomTab({ active }: { active: Tab }) {
  const { reset, navigate, today } = useApp();
  const go = (t: Tab) => reset(t === 'today' ? [{ name: 'calendar' }, { name: 'day', date: today }] : { name: t });
  const Item = ({ t, label }: { t: Tab; label: string }) => {
    const on = active === t;
    return (
      <Pressable onPress={() => go(t)} accessibilityLabel={label} style={st.item}>
        {on ? <View style={st.activeBg} /> : null}
        <TabIcon name={t} color={on ? colors.mint : colors.white} />
        {on ? <View style={st.dot} /> : null}
      </Pressable>
    );
  };
  return (
    <View pointerEvents="box-none" style={st.wrap}>
      <View style={st.bar}>
        <Item t="calendar" label="달력" />
        <Item t="today" label="오늘" />
        <Pressable onPress={() => navigate({ name: 'add' })} accessibilityLabel="일정 추가" style={st.item}><AddClover size={38} /></Pressable>
        <Item t="goals" label="목표" />
        <Item t="settings" label="설정" />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 26, alignItems: 'center' },
  bar: {
    width: 337, height: 55, borderRadius: 27.5, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  item: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  activeBg: { position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(11,212,192,0.22)' },
  dot: { position: 'absolute', bottom: 7, width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.mint, opacity: 0 },
});
