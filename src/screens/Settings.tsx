// H 설정 + 항목별 상세 (S-01 ~ S-09)
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomTab } from '../components/BottomTab';
import { Button, Card, Divider, Pill, Row, Rows, Screen, Section, Stepper, TextLink, Toggle, TopBar , useTopInset } from '../components/ui';
import { DangerStar, TightStar } from '../components/icons';
import { DominoArt, DominoType } from '../components/Domino';
import { colors, fonts, type } from '../theme';
import { useApp } from '../state/AppState';
import { paceFor, fmtH } from '../lib/chain';
import { dotDate } from '../lib/time';
import type { Settings } from '../data/types';

export function SettingsScreen() {
  const { settings, navigate, pace, chains, demo, enterDemo, showToast } = useApp();
  const types = [...new Set(pace.map(p => p.taskType))];
  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 29, paddingTop: useTopInset(), paddingBottom: 130 }}>
        <Text style={{ fontFamily: fonts.regular, fontSize: 13, letterSpacing: 1, color: '#000' }}>SETTINGS</Text>
        <Text style={{ fontFamily: fonts.titleRegular, fontSize: 42.4, lineHeight: 51, color: '#000', marginTop: 9, marginBottom: 32 }}>설정</Text>
        <Section title="시간"><Card><Rows items={[
          <Row label="수면 시간" value={`${settings.sleepThisWeek ?? settings.sleepHours}시간`} onPress={() => navigate({ name: 'setting', key: 'sleep' })} />,
          <Row label="하루 작업 상한" value={`${settings.workCap}시간`} onPress={() => navigate({ name: 'setting', key: 'cap' })} />,
          <Row label="기본 버퍼" value={`${settings.bufferHours}시간`} onPress={() => navigate({ name: 'setting', key: 'buffer' })} />,
        ]} /></Card></Section>
        <Section title="연결"><Card><Row label="폰 캘린더 연결" value={settings.calendarConnected ? '연결됨' : '연결 안 됨'} onPress={() => navigate({ name: 'setting', key: 'calendar' })} /></Card></Section>
        <Section title="내 기록"><Card><Row label="이번 학기 막아 낸 연쇄" value={`${chains.length + (demo ? 9 : 0)}번`} onPress={() => navigate({ name: 'setting', key: 'chains' })} /></Card></Section>
        <Section title="내 속도"><Card>{types.length ? <Rows items={types.map(t => <Row key={t} label={t} value={`×${paceFor(t, pace).toFixed(1)}`} onPress={() => navigate({ name: 'setting', key: `pace:${t}` })} />)} /> : <Row label="아직 기록이 없어요" />}</Card></Section>
        <Section title="기타"><Card><Rows items={[
          <Row label="시간표" value={settings.semester} onPress={() => navigate({ name: 'ttResult' })} />,
          <Row label="시간표 가져오기" value="텍스트 · 직접" onPress={() => navigate({ name: 'ttImport' })} />,
          <Row label="알림" value={settings.alerts.danger ? '켜짐' : '꺼짐'} onPress={() => navigate({ name: 'setting', key: 'alerts' })} />,
          <Row label="발표용 데모 모드" value={demo ? '켜짐' : '꺼짐'} onPress={() => { if (!demo) { enterDemo(); showToast({ message: '데모 모드: 예시 일정으로 바꿨어요 (저장 안 됨)' }); } }} />,
        ]} /></Card></Section>
      </ScrollView>
      <BottomTab active="settings" />
    </View>
  );
}

// 설정 상세 공통 (피그마 S-01~09)
const CAP = { fontFamily: fonts.regular, fontSize: 12, lineHeight: 15, color: '#6B6B75' } as const;
function DHead({ label, title }: { label: string; title: string }) {
  return <View style={{ marginTop: -5, marginBottom: 37, marginLeft: 1 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, color: '#6B6B75' }}>{label}</Text><Text style={{ fontFamily: fonts.semibold, fontSize: 28, lineHeight: 35, color: '#111', marginTop: 6 }}>{title}</Text></View>;
}
function MintStepper({ value, onChange, min, max }: { value: number; onChange: (v: number) => void; min: number; max: number }) {
  const c = (v: number) => Math.max(min, Math.min(max, v));
  const Btn = ({ t, d }: { t: string; d: number }) => <Pressable onPress={() => onChange(c(value + d))} accessibilityLabel={d > 0 ? '늘리기' : '줄이기'} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#F2F2F5', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.regular, fontSize: 20, color: '#111' }}>{t}</Text></Pressable>;
  return (
    <View style={{ height: 92, borderRadius: 100, backgroundColor: colors.mint, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15 }}>
      <Btn t="−" d={-0.5} />
      <View style={{ flexDirection: 'row', alignItems: 'baseline' }}><Text style={{ fontFamily: fonts.semibold, fontSize: 37, color: '#111' }}>{value}</Text><Text style={{ fontFamily: fonts.regular, fontSize: 25, color: '#111', marginLeft: 4 }}>시간</Text></View>
      <Btn t="+" d={0.5} />
    </View>
  );
}

export function SettingDetailScreen({ k }: { k: string }) {
  const { settings, setSettings, back, showToast, pace, setPace, chains, demo } = useApp();
  const [s, setS] = useState<Settings>(settings);
  const save = () => { setSettings(s); back(); showToast({ message: '저장했어요 · 남은 시간을 다시 계산했어요' }); };
  const Big = ({ label, title, value, onChange, cap, chips, rows }: { label: string; title: string; value: number; onChange: (v: number) => void; cap: string; chips?: number[]; rows?: [string, string][] }) => (
    <Screen scroll footer={<Button label="저장" onPress={save} />}>
      <TopBar /><DHead label={label} title={title} />
      <MintStepper value={value} onChange={onChange} min={1} max={16} />
      {chips ? <Section title="빠르게 고르기" style={{ marginTop: 22 }}><View style={{ flexDirection: 'row', gap: 8 }}>{chips.map(c => <Pill key={c} small label={`${c}시간`} selected={value === c} onPress={() => onChange(c)} />)}</View></Section> : null}
      {rows ? <Section title="이렇게 나눠 써요" style={{ marginTop: 22 }}><Card><Rows items={rows.map(([l, v]) => <Row key={l} label={l} value={v} />)} /></Card></Section> : null}
      <Text style={[CAP, { marginTop: 18 }]}>{cap}</Text>
    </Screen>
  );
  if (k === 'sleep') return (
    <Screen scroll footer={<Button label="저장" onPress={save} />}>
      <TopBar /><DHead label="SLEEP" title={`수면 시간`} />
      <MintStepper value={s.sleepHours} onChange={v => setS({ ...s, sleepHours: v })} min={4} max={12} />
      <Card style={{ marginTop: 16 }}><Rows items={[<Row label="잠드는 시간" value={s.bed} />, <Row label="일어나는 시간" value={s.wake} />]} /></Card>
      <Section title="이번 주만" style={{ marginTop: 22 }}>
        <Card><Row label="이번 주만 다르게" right={<Toggle value={s.sleepThisWeek != null} onChange={v => setS({ ...s, sleepThisWeek: v ? s.sleepHours - 1 : undefined })} />} /></Card>
        {s.sleepThisWeek != null ? <View style={{ marginTop: 12 }}><Stepper value={s.sleepThisWeek} onChange={v => setS({ ...s, sleepThisWeek: v })} min={4} max={12} /></View> : null}
        <Text style={[CAP, { marginTop: 8 }]}>대안에서 잠을 줄이면 여기에 표시돼요. 다음 주 월요일에 원래대로 돌아가요.</Text>
      </Section>
      <Text style={CAP}>남은 시간을 계산할 때 매일 밤 {s.sleepThisWeek ?? s.sleepHours}시간을 먼저 빼요.</Text>
    </Screen>
  );
  if (k === 'cap') return <Big label="WORK CAP" title="하루 작업 상한" value={s.workCap} onChange={v => setS({ ...s, workCap: v })} chips={[4, 6, 8, 10]} cap={`하루에 과제에 쓸 수 있는 최대 시간이에요. 빈 시간이 더 많아도 계산에는 하루 ${s.workCap}시간까지만 넣어요.`} />;
  if (k === 'buffer') return <Big label="BUFFER" title="기본 버퍼" value={s.bufferHours} onChange={v => setS({ ...s, bufferHours: v })} rows={[['밥', `${fmtH(s.bufferHours * 0.5)}시간`], ['이동', `${fmtH(s.bufferHours / 3)}시간`], ['휴식', `${fmtH(s.bufferHours / 6)}시간`]]} cap={`일정이 없는 시간에서도 하루 ${s.bufferHours}시간은 쓰지 못하는 시간으로 빼 둬요.`} />;
  if (k === 'calendar') return (
    <Screen scroll footer={<Button kind="secondary" label={s.calendarConnected ? '지금 동기화' : '연결하기'} onPress={() => { setS({ ...s, calendarConnected: true }); setSettings({ ...s, calendarConnected: true }); showToast({ message: '폰 캘린더 연결은 준비 중이에요' }); }} />}>
      <TopBar /><DHead label="CALENDAR" title={`폰 캘린더 연결`} />
      <Card style={{ paddingVertical: 16 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s.calendarConnected ? colors.mint : colors.gray2 }} /><Text style={type.subtitle}>{s.calendarConnected ? '연결됨' : '연결 안 됨'}</Text></View></Card>
      <Text style={[CAP, { marginTop: 16 }]}>가져온 일정은 모두 "옮길 수 있음"으로 들어와요. 달력에서 하나씩 바꿀 수 있어요.</Text>
      {s.calendarConnected ? <TextLink label="연결 해제" color={colors.magenta} onPress={() => { setS({ ...s, calendarConnected: false }); setSettings({ ...s, calendarConnected: false }); }} style={{ marginTop: 20 }} /> : null}
    </Screen>
  );
  if (k === 'chains') {
    const n = chains.length + (demo ? 9 : 0); const types: DominoType[] = ['clover', 'penguin', 'face', 'star', 'spark'];
    return (
      <Screen scroll><TopBar /><DHead label="MY RECORD" title={`막아 낸 연쇄`} />
        <Card style={{ paddingVertical: 20 }}>
          <Text style={{ fontFamily: fonts.num, fontSize: 72, color: colors.black }}>{n}<Text style={type.subtitle}>번</Text></Text>
          <View style={{ flexDirection: 'row', gap: 5, marginVertical: 12, flexWrap: 'wrap' }}>{Array.from({ length: Math.min(n, 12) }, (_, i) => <DominoArt key={i} type={types[i % 5]} width={18} id={`cr${i}`} />)}</View>
          <Text style={CAP}>이번 학기에 대안을 적용해서 막아 낸 연쇄예요.</Text>
        </Card>
        <Section title="최근 기록" style={{ marginTop: 22 }}><Card>{chains.length ? <Rows items={chains.slice(0, 6).map((c, i) => <Row key={i} label={`${dotDate(c.date)} ${c.added}`} value={`${c.task} +${fmtH(c.gained)}h`} valueColor={colors.blue} />)} /> : <Row label="아직 기록이 없어요" />}</Card></Section>
      </Screen>
    );
  }
  if (k.startsWith('pace:')) {
    const t = k.slice(5); const recs = pace.filter(p => p.taskType === t);
    return (
      <Screen scroll><TopBar /><DHead label="MY PACE" title={`${t} 속도`} />
        <Card style={{ paddingVertical: 20 }}><Text style={{ fontFamily: fonts.num, fontSize: 72 }}>×{paceFor(t, pace).toFixed(1)}</Text><Text style={CAP}>{t}는 예상보다 {paceFor(t, pace).toFixed(1)}배 걸렸어요. 다음 예상 시간에 자동으로 곱해요.</Text></Card>
        <Section title="완료 기록" style={{ marginTop: 22 }}><Card><Rows items={recs.map((r, i) => <Row key={i} label={r.title ?? t} value={r.estimate ? `${fmtH(r.estimate)}h → ${fmtH(r.actual ?? r.estimate)}h` : `×${r.ratio}`} />)} /></Card>
          <Text style={[CAP, { marginTop: 8 }]}>기록이 3번 이상 쌓이면 반영돼요.</Text></Section>
        <TextLink label="기록 초기화" color={colors.magenta} onPress={() => { setPace(pace.filter(p => p.taskType !== t)); back(); }} />
      </Screen>
    );
  }
  // alerts
  return (
    <Screen scroll footer={<Button label="저장" onPress={save} />}>
      <TopBar /><DHead label="ALERTS" title={`알림`} />
      <Section title="위험도 알림"><Card><Rows items={[
        <Row label="위험해요" right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><DangerStar size={12} /><Toggle value={s.alerts.danger} onChange={v => setS({ ...s, alerts: { ...s.alerts, danger: v } })} /></View>} />,
        <Row label="빠듯해요" right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><TightStar size={12} /><Toggle value={s.alerts.tight} onChange={v => setS({ ...s, alerts: { ...s.alerts, tight: v } })} /></View>} />,
      ]} /></Card><Text style={[CAP, { marginTop: 8 }]}>일정을 추가하지 않아도, 시간이 지나 위험도가 바뀌면 알려 드려요.</Text></Section>
      <Section title="마감 알림"><Card><Row label="마감 전 알림" right={<Toggle value={s.alerts.deadline} onChange={v => setS({ ...s, alerts: { ...s.alerts, deadline: v } })} />} /></Card>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>{['하루 전', '3시간 전', '1시간 전'].map(x => <Pill key={x} small label={x} selected={s.alerts.deadlineBefore === x} onPress={() => setS({ ...s, alerts: { ...s.alerts, deadlineBefore: x } })} />)}</View></Section>
      <Section title="하루 시작"><Card><Row label="아침 브리핑" value={s.alerts.briefing} /></Card></Section>
    </Screen>
  );
}
