// H 설정 + 항목별 상세 (S-01 ~ S-09)
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomTab } from '../components/BottomTab';
import { Button, Card, Divider, Pill, Row, Rows, Screen, Section, Slider, Stepper, TextLink, Toggle, TopBar , useTopInset } from '../components/ui';
import { DangerStar, TightStar } from '../components/icons';
import { DominoArt, DominoType } from '../components/Domino';
import { colors, fonts, type } from '../theme';
import { useApp } from '../state/AppState';
import { paceFor, fmtH } from '../lib/chain';
import { dotDate, timeOf } from '../lib/time';
import { DangerStar8 } from '../components/fig';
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
// 설정 상세 공통 (피그마 S-04~06): 머리글 · 카드 · 51×31 토글
const SCARD = { backgroundColor: '#FBFBFB', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', boxShadow: '0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.07), inset 0px 1px 4px #FFFFFF' } as any;
function SHead({ label, title, mt }: { label: string; title: string; mt: number }) {
  return <View style={{ marginTop: mt, marginLeft: 1 }}>
    <Text style={{ fontFamily: fonts.semibold, fontSize: 12, lineHeight: 15, letterSpacing: 0.96, color: '#6B6B75' }}>{label}</Text>
    <Text style={{ fontFamily: fonts.semibold, fontSize: 28, lineHeight: 35, letterSpacing: -0.84, color: '#111', marginTop: 6 }}>{title}</Text>
  </View>;
}
function Tog51({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return <Pressable onPress={() => onChange(!value)} style={{ width: 51, height: 31, borderRadius: 15.5, backgroundColor: value ? colors.mint : '#D6D4CD', justifyContent: 'center' }}>
    <View style={{ position: 'absolute', left: value ? 22 : 2, width: 27, height: 27, borderRadius: 13.5, backgroundColor: '#fff', boxShadow: '0px 1px 3px rgba(0,0,0,0.15)' } as any} />
  </Pressable>;
}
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
  const { settings, setSettings, back, showToast, pace, setPace, chains, demo, events, now } = useApp();
  const [cals, setCals] = useState([true, true, false]); const [auto, setAuto] = useState(true); const [synced, setSynced] = useState(timeOf(now));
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
  if (k === 'calendar') {
    // S-04 폰 캘린더 연결 (371:364)
    const on = s.calendarConnected;
    const n = events.filter(e => e.kind !== 'class').length;
    return (
      <Screen scroll footer={<View style={{ marginBottom: 24 }}>
        <Button label={on ? '지금 동기화' : '연결하기'} onPress={() => { setS({ ...s, calendarConnected: true }); setSettings({ ...s, calendarConnected: true }); setSynced(timeOf(now)); showToast({ message: on ? '동기화했어요' : '폰 캘린더를 연결했어요' }); }} />
        {on ? <Pressable onPress={() => { setS({ ...s, calendarConnected: false }); setSettings({ ...s, calendarConnected: false }); }} style={{ alignSelf: 'center', marginTop: 14 }}><Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 17, color: colors.magenta, textDecorationLine: 'underline' }}>연결 해제</Text></Pressable> : null}
      </View>}>
        <TopBar /><SHead label="CALENDAR" title="폰 캘린더 연결" mt={-3} />
        <View style={[SCARD, { marginTop: 24, height: 81, borderRadius: 100, paddingLeft: 29, justifyContent: 'center' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <DangerStar8 size={18} color={on ? colors.magenta : '#C5C5C5'} />
            <Text style={{ fontFamily: fonts.medium, fontSize: 18, lineHeight: 22, color: '#111', marginLeft: 5 }}>{on ? '연결됨' : '연결 안 됨'}</Text>
          </View>
          <Text style={{ fontFamily: fonts.regular, fontSize: 13, lineHeight: 16, color: '#6B6B75', marginTop: 6, marginLeft: 2 }}>{on ? `일정 ${n}개 가져옴 · 마지막 동기화 오늘 ${synced}` : '연결하면 폰 캘린더 일정을 가져와요'}</Text>
        </View>
        <Text style={{ fontFamily: fonts.medium, fontSize: 13, lineHeight: 16, color: '#111', marginTop: 25 }}>가져올 캘린더</Text>
        <View style={[SCARD, { marginTop: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 6, boxShadow: '0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.07)' } as any]}>
          {(['개인', '학교', '공휴일'] as const).map((c, i) => (
            <View key={c}>
              {i ? <View style={{ height: 1, backgroundColor: 'rgba(17,17,17,0.08)' }} /> : null}
              <View style={{ height: 52, flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 15, color: '#111' }}>{c}</Text>
                <Tog51 value={cals[i]} onChange={v => setCals(cals.map((x, j) => (j === i ? v : x)))} />
              </View>
            </View>
          ))}
        </View>
        <Text style={[CAP, { marginTop: 24 }]}>가져온 일정은 모두 "옮길 수 있음"으로 들어와요. 달력에서 하나씩 바꿀 수 있어요.</Text>
      </Screen>
    );
  }
  if (k === 'chains') {
    // S-05 막아 낸 연쇄 (371:396)
    const n = chains.length + (demo ? 9 : 0);
    const PAT = ['#111111', '#3157FF', '#111111', '#FF2EA6', '#111111', '#3157FF', '#111111', '#111111', '#3157FF', '#111111', '#FF2EA6'];
    const CARD = { backgroundColor: '#FBFBFB', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', boxShadow: '0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.07), inset 0px 1px 4px #FFFFFF' } as any;
    return (
      <Screen scroll><TopBar />
        <View style={{ marginTop: -6, marginLeft: 1 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 12, lineHeight: 15, letterSpacing: 0.96, color: '#6B6B75' }}>MY RECORD</Text>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 28, lineHeight: 35, letterSpacing: -0.84, color: '#111', marginTop: 6 }}>막아 낸 연쇄</Text>
        </View>
        <View style={[CARD, { marginTop: 24, paddingLeft: 16, paddingRight: 16, paddingTop: 22, paddingBottom: 22 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 28, lineHeight: 35, letterSpacing: -0.84, color: '#111' }}>{n}</Text>
            <Text style={{ fontFamily: fonts.regular, fontSize: 20, lineHeight: 25, color: '#111', marginLeft: 6, marginBottom: 2 }}>번</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
            {Array.from({ length: Math.min(n, 13) }, (_, i) => <View key={i} style={{ width: 16, height: 30, borderRadius: 4, backgroundColor: PAT[i % PAT.length] }} />)}
          </View>
          <Text style={{ fontFamily: fonts.regular, fontSize: 12, lineHeight: 15, color: '#6B6B75', marginTop: 14 }}>이번 학기에 대안을 적용해서 막아 낸 연쇄예요.</Text>
        </View>
        <Text style={{ fontFamily: fonts.medium, fontSize: 13, lineHeight: 16, color: '#111', marginTop: 22 }}>최근 기록</Text>
        <View style={[CARD, { marginTop: 10, paddingHorizontal: 16, paddingVertical: 6 }]}>
          {chains.length ? chains.slice(0, 6).map((c, i) => (
            <View key={i}>
              {i ? <View style={{ height: 1, backgroundColor: 'rgba(17,17,17,0.08)' }} /> : null}
              <View style={{ height: 52, flexDirection: 'row', alignItems: 'center' }}>
                <Text numberOfLines={1} style={{ flex: 1, fontFamily: fonts.regular, fontSize: 15, color: '#111' }}>{dotDate(c.date)} {c.added}</Text>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.blue }}>{c.task} +{fmtH(c.gained)}h</Text>
              </View>
            </View>
          )) : <View style={{ height: 52, justifyContent: 'center' }}><Text style={{ fontFamily: fonts.regular, fontSize: 15, color: '#111' }}>아직 기록이 없어요</Text></View>}
        </View>
      </Screen>
    );
  }
  if (k.startsWith('pace:')) {
    // S-06 내 속도 (371:433)
    const t = k.slice(5); const recs = pace.filter(p => p.taskType === t); const r = paceFor(t, pace).toFixed(1);
    return (
      <Screen scroll><TopBar /><SHead label="MY PACE" title={`${t.replace(/ 준비$/, '')} 속도`} mt={-6} />
        <View style={[SCARD, { marginTop: 24, paddingHorizontal: 16, paddingTop: 22, paddingBottom: 22 }]}>
          <Text style={{ fontFamily: fonts.numSemibold, fontSize: 28, lineHeight: 33, letterSpacing: -0.84, color: colors.magenta }}>×{r}</Text>
          <Text style={[CAP, { marginTop: 8 }]}>{t}는 예상보다 {r}배 오래 걸렸어요. 다음 {t}의 예상 시간에 자동으로 곱해요.</Text>
        </View>
        <Text style={{ fontFamily: fonts.medium, fontSize: 13, lineHeight: 16, color: '#111', marginTop: 24 }}>완료 기록</Text>
        <View style={[SCARD, { marginTop: 10, paddingHorizontal: 16, paddingVertical: 6 }]}>
          {recs.length ? recs.map((x, i) => (
            <View key={i}>
              {i ? <View style={{ height: 1, backgroundColor: 'rgba(17,17,17,0.08)' }} /> : null}
              <View style={{ height: 52, flexDirection: 'row', alignItems: 'center' }}>
                <Text numberOfLines={1} style={{ flex: 1, fontFamily: fonts.regular, fontSize: 15, color: '#111' }}>{x.title ?? t}</Text>
                <Text style={{ fontFamily: fonts.regular, fontSize: 15, color: '#111' }}>{x.estimate ? `${fmtH(x.estimate)}h → ${fmtH(x.actual ?? x.estimate)}h` : `×${x.ratio}`}</Text>
              </View>
            </View>
          )) : <View style={{ height: 52, justifyContent: 'center' }}><Text style={{ fontFamily: fonts.regular, fontSize: 15, color: '#111' }}>아직 기록이 없어요</Text></View>}
        </View>
        <Text style={[CAP, { marginTop: 10 }]}>기록이 3번 이상 쌓이면 반영돼요. 평균을 소수점 한 자리로 반올림해요.</Text>
        <View style={[SCARD, { marginTop: 22, height: 66, borderRadius: 133, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center' }]}>
          <Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 15, color: '#111' }}>자동 반영</Text>
          <Tog51 value={auto} onChange={setAuto} />
        </View>
        <Pressable onPress={() => { setPace(pace.filter(p => p.taskType !== t)); back(); }} style={{ alignSelf: 'center', marginTop: 22 }}><Text style={{ fontFamily: fonts.medium, fontSize: 14, lineHeight: 17, color: '#6B6B75', textDecorationLine: 'underline' }}>기록 초기화</Text></Pressable>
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

// ── S-01 MY DAY · 나의 하루를 알려주세요 (450:1885) — 온보딩 다음, 시간표 가져오기 전에 한 번 ──
const hm = (h: number) => { const x = ((h % 24) + 24) % 24; return `${String(Math.floor(x)).padStart(2, '0')}:${x % 1 ? '30' : '00'}`; };
const hOf = (s: string) => Number(s.slice(0, 2)) + Number(s.slice(3, 5)) / 60;
const AVG = { wake: 8, bed: 25, cap: 6, buffer: 3 } as const;
type MyKey = keyof typeof AVG;
export function MyDayScreen() {
  const { settings, setSettings, events, reset, navigate, canGoBack, back } = useApp();
  const top = useTopInset();
  const [v, setV] = useState({ wake: hOf(settings.wake), bed: hOf(settings.bed) < 12 ? hOf(settings.bed) + 24 : hOf(settings.bed), cap: settings.workCap, buffer: settings.bufferHours });
  const [avg, setAvg] = useState<Record<MyKey, boolean>>({ wake: false, bed: false, cap: false, buffer: false });
  const set = (k: MyKey, x: number) => { setV(p => ({ ...p, [k]: x })); setAvg(a => ({ ...a, [k]: false })); };
  const useAvg = (k: MyKey) => { setV(p => ({ ...p, [k]: AVG[k] })); setAvg(a => ({ ...a, [k]: true })); };
  const sleep = Math.max(0, (v.wake + 24 - v.bed) % 24 || 0);
  // 하루 평균 수업 시간 (등록된 수업 기준, 일주일 나누기 7)
  const cls = events.filter(e => e.kind === 'class' && e.start && e.end);
  const weeks = Math.max(1, new Set(cls.map(e => e.start!.slice(0, 8) + Math.floor(Number(e.start!.slice(8, 10)) / 7))).size);
  const classPerDay = cls.reduce((s, e) => s + (hOf(e.end!.slice(11, 16)) - hOf(e.start!.slice(11, 16))), 0) / (7 * weeks);
  const free = Math.max(0, Math.min(v.cap, 24 - sleep - v.buffer - classPerDay));
  const ext = settings.calendarConnected ? events.filter(e => e.kind !== 'class').length : 0;
  const start = () => {
    setSettings({ ...settings, wake: hm(v.wake), bed: hm(v.bed), sleepHours: sleep, workCap: v.cap, bufferHours: v.buffer });
    reset({ name: 'ttImport' });
  };
  const Lbl = ({ t }: { t: string }) => <Text style={{ fontFamily: fonts.light, fontSize: 15, lineHeight: 19, color: '#000', flex: 1 }}>{t}</Text>;
  const Val = ({ t }: { t: string }) => <Text style={{ fontFamily: fonts.medium, fontSize: 20, lineHeight: 25, color: '#000' }}>{t}</Text>;
  const Ends = ({ a, b }: { a: string; b: string }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: -6 }}><Text style={my.end}>{a}</Text><Text style={my.end}>{b}</Text></View>;
  const Unsure = ({ k }: { k: MyKey }) => avg[k]
    ? <Pressable onPress={() => setAvg(x => ({ ...x, [k]: false }))} style={[my.chip, { borderColor: colors.blue, backgroundColor: '#F6F8F8', width: 157 }, { boxShadow: SHADOW } as any]}><Text style={{ fontFamily: fonts.medium, fontSize: 14, color: colors.blue }}>✓ 평균값으로 계산 중</Text></Pressable>
    : <Pressable onPress={() => useAvg(k)} style={[my.chip, { boxShadow: SHADOW } as any]}><Text style={{ fontFamily: fonts.medium, fontSize: 14, color: '#000' }}>잘 모르겠어요</Text></Pressable>;
  const Line = () => <View style={{ height: 1, backgroundColor: 'rgba(0,0,0,0.2)' }} />;
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 28, paddingTop: top, paddingBottom: 39 }} showsVerticalScrollIndicator={false}>
        <TopBar onBack={canGoBack ? back : () => navigate({ name: 'onboarding' })} />
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 17, letterSpacing: 1.12, color: '#000', marginTop: 0, marginLeft: 1 }}>MY DAY</Text>
        <Text style={{ fontFamily: fonts.num, fontSize: 42.4, lineHeight: 50, color: '#000', marginTop: 8, marginLeft: 1 }}>나의 하루를{'\n'}알려주세요</Text>
        <Text style={{ fontFamily: fonts.light, fontSize: 14, lineHeight: 17, color: 'rgba(0,0,0,0.5)', marginTop: 7, marginLeft: 1 }}>막대를 끌어서 맞춰 주세요</Text>
        {/* 일어나는 시간 (y310) */}
        <View style={{ marginTop: 50, flexDirection: 'row', alignItems: 'center' }}><Lbl t="일어나는 시간" /><Val t={hm(v.wake)} /></View>
        <View style={{ marginTop: 5 }}><Slider value={v.wake} min={0} max={23.5} onChange={x => set('wake', x)} /></View>
        <Ends a="00:00" b="23:30" />
        <View style={{ marginTop: 9 }}><Unsure k="wake" /></View>
        <View style={{ marginTop: 15 }}><Line /></View>
        {/* 잠드는 시간 (y462) */}
        <View style={{ marginTop: 22, flexDirection: 'row', alignItems: 'center' }}><Lbl t="잠드는 시간" /><Val t={hm(v.bed)} /></View>
        <View style={{ marginTop: 5 }}><Slider value={v.bed} min={12} max={35.5} onChange={x => set('bed', x)} /></View>
        <Ends a="12:00" b="다음날 11:30" />
        <View style={{ marginTop: 9 }}><Unsure k="bed" /></View>
        <View style={{ marginTop: 15 }}><Line /></View>
        {/* 하루 최대 공부 (y618) */}
        <View style={{ marginTop: 26, flexDirection: 'row', alignItems: 'center' }}><Lbl t="하루 최대 공부" /><Val t={`${v.cap}시간`} /></View>
        <View style={{ marginTop: 5 }}><Slider value={v.cap} min={1} max={14} onChange={x => set('cap', x)} /></View>
        <View style={{ marginTop: 7 }}><Unsure k="cap" /></View>
        <View style={{ marginTop: 15 }}><Line /></View>
        {/* 꼭 빼둘 시간 (y757) */}
        <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center' }}><Lbl t="꼭 빼둘 시간 (밥 • 이동 • 휴식)" /><Val t={`${v.buffer}시간`} /></View>
        <View style={{ marginTop: 5 }}><Slider value={v.buffer} min={0} max={8} onChange={x => set('buffer', x)} /></View>
        <View style={{ marginTop: 7 }}><Unsure k="buffer" /></View>
        <View style={{ marginTop: 15 }}><Line /></View>
        {/* 폰 캘린더 연결 (y899) */}
        <Pressable onPress={() => navigate({ name: 'setting', key: 'calendar' })} style={{ height: 63, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: '#000', flex: 1 }}>폰 캘린더 연결</Text>
          <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: settings.calendarConnected ? colors.magenta : 'rgba(0,0,0,0.5)' }}>{settings.calendarConnected ? `연결됨 • ${ext}개` : '연결 안 됨'}</Text>
          <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: '#000', marginLeft: 17 }}>{'>'}</Text>
        </Pressable>
        <Line />
        {/* 7h 하루에 쓸 수 있는 시간 (y967) */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 26, marginLeft: 7 }}>
          <Text style={{ fontFamily: fonts.numMedium, fontSize: 60, lineHeight: 71, color: colors.magenta, minWidth: 90 }}>{fmtH(free)}h</Text>
          <Text style={{ fontFamily: fonts.light, fontSize: 14, lineHeight: 17, color: '#000', marginLeft: 7, marginBottom: 9 }}>하루에 쓸 수 있는 시간</Text>
        </View>
        <Pressable onPress={start} style={[my.start, { boxShadow: SHADOW } as any]}><Text style={{ fontFamily: fonts.title, fontSize: 15, color: '#111' }}>시작하기</Text></Pressable>
      </ScrollView>
    </View>
  );
}
const SHADOW = 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)';
const my = StyleSheet.create({
  end: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 16, color: 'rgba(0,0,0,0.5)' },
  chip: { alignSelf: 'flex-start', width: 108, height: 33, borderRadius: 100, backgroundColor: '#FBFBFB', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', alignItems: 'center', justifyContent: 'center' },
  start: { marginTop: 20, height: 55, borderRadius: 27.5, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
});
