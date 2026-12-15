// D 새 일정: 종류 · 색 · 이름 · 날짜(달력 팝업) · 시간(휠 팝업) · 하루 종일 · 걸리는 시간 · 중요도
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, FieldLabel, Pill, Screen, Slider, Toggle, TopBar } from '../components/ui';
import { Chevron, DangerStar, TightStar } from '../components/icons';
import { DominoArt } from '../components/Domino';
import { colors, fonts, shadow, type, userColors } from '../theme';
import { newId, useApp } from '../state/AppState';
import type { Importance, Kind } from '../data/types';
import { addDays, daysInMonth, firstWeekday, info, pad, WD, ymd } from '../lib/time';
import { demoAddPreset } from '../data/sample';
import { riskByDate, paceFor } from '../lib/chain';

type Chip = 'assignment' | 'work' | 'appointment' | 'chore' | 'goal';
const CHIPS: { k: Chip; label: string }[] = [{ k: 'assignment', label: '과제' }, { k: 'work', label: '알바' }, { k: 'appointment', label: '약속' }, { k: 'chore', label: '기타' }, { k: 'goal', label: '목표' }];
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fromMin = (m: number) => `${pad(Math.floor((m % 1440) / 60))}:${pad(m % 60)}`;

export function AddEventScreen({ date }: { date?: string }) {
  const { submitEvent, demo, today, statuses, pace, navigate } = useApp();
  const preset = demo && !date ? demoAddPreset : undefined;
  const [kind, setKind] = useState<Chip>(preset?.kind ?? 'appointment');
  const [color, setColor] = useState(colors.mint);
  const [title, setTitle] = useState(preset?.title ?? '');
  const [day, setDay] = useState(preset?.date ?? date ?? today);
  const [from, setFrom] = useState(preset?.from ?? '19:00');
  const [len, setLen] = useState(preset ? (toMin(preset.to) - toMin(preset.from)) / 60 : 2);
  const [allDay, setAllDay] = useState(false);
  const [imp, setImp] = useState<Importance>('flexible');
  const [est, setEst] = useState(4);
  const [pop, setPop] = useState<'date' | 'time' | null>(null);
  const [err, setErr] = useState('');
  const to = fromMin(toMin(from) + Math.round(len * 60));
  const isTask = kind === 'assignment';
  const pick = (k: Chip) => { if (k === 'goal') { navigate({ name: 'goals' }); return; } setKind(k); setImp(k === 'assignment' || k === 'work' ? 'must' : 'flexible'); if (k !== 'chore') setAllDay(false); };
  const save = () => {
    if (!title.trim()) { setErr('이름을 입력해 주세요'); return; }
    const base = { title: title.trim(), kind: kind as Kind, importance: imp, color };
    if (isTask) submitEvent({ ...base, deadline: `${day}T${from}`, estimate: est, progress: 0, taskType: /레포트|보고서/.test(title) ? '레포트' : /발표/.test(title) ? '발표 준비' : '과제' });
    else if (allDay) submitEvent({ ...base, allDay: true, date: day });
    else {
      const end = toMin(from) + Math.round(len * 60);
      const endDate = end >= 1440 ? addDays(day, 1) : day;
      submitEvent({ ...base, start: `${day}T${from}`, end: `${endDate}T${fromMin(end)}` });
    }
  };
  const di = info(day);
  return (
    <Screen footer={<Button label={isTask || allDay ? '저장' : '저장하고 도미노 확인'} onPress={save} />}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 30 }}>
        <TopBar />
        <Text style={[type.label, { marginBottom: 6 }]}>NEW</Text>
        <Text style={[type.hero, { marginBottom: 20 }]}>새 일정</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{CHIPS.map(c => <Pill key={c.k} label={c.label} selected={kind === c.k} onPress={() => pick(c.k)} />)}</View>
        {!isTask ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 }}>
          <Text style={type.caption}>색상</Text>
          {userColors.slice(0, 3).map(c => <Pressable key={c} onPress={() => setColor(c)} accessibilityLabel="색 선택" style={[st.swatch, { backgroundColor: c }, color === c && { borderWidth: 2, borderColor: colors.mintLight }]} />)}
        </View> : null}
        <View style={{ marginTop: 18 }}>
          <FieldLabel>이름</FieldLabel>
          <TextInput value={title} onChangeText={t => { setTitle(t); setErr(''); }} placeholder={isTask ? '예: 디자인사 레포트' : kind === 'chore' ? '예: 엄마 생일' : '예: 친구 약속'} placeholderTextColor={colors.gray2} style={st.input} />
          {err ? <Text style={[type.caption, { color: colors.magenta, marginTop: 4 }]}>{err}</Text> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 16, marginTop: 18 }}>
          <Pressable style={{ flex: 1 }} onPress={() => setPop(pop === 'date' ? null : 'date')}>
            <FieldLabel>{isTask ? '마감 날짜' : '날짜'}</FieldLabel>
            <Text style={[st.input, pop === 'date' && st.active]}>{`${pad(di.m)}.${pad(di.d)} (${WD[di.wd]})`}</Text>
          </Pressable>
          {!allDay ? <Pressable style={{ flex: 1 }} onPress={() => setPop(pop === 'time' ? null : 'time')}>
            <FieldLabel>{isTask ? '마감 시간' : '시간'}</FieldLabel>
            <Text style={[st.input, pop === 'time' && st.active]}>{isTask ? from : `${from} - ${to}`}</Text>
          </Pressable> : <View style={{ flex: 1 }} />}
        </View>
        {pop === 'date' ? <DatePopover value={day} onPick={d => { setDay(d); setPop(null); }} risks={riskByDate(statuses)} /> : null}
        {pop === 'time' ? <TimePopover from={from} len={isTask ? 0 : len} onChange={(f, l) => { setFrom(f); if (!isTask) setLen(l); }} onClose={() => setPop(null)} task={isTask} /> : null}
        {kind === 'chore' ? <View style={st.toggleRow}>
          <View style={{ flex: 1 }}><Text style={type.bodyMedium}>하루 종일</Text><Text style={type.caption}>생일·기념일처럼 날짜만 기록해요{'\n'}남은 시간 계산에는 포함되지 않아요</Text></View>
          <Toggle value={allDay} onChange={setAllDay} />
        </View> : null}
        {isTask ? <View style={{ marginTop: 22 }}>
          <View style={{ flexDirection: 'row' }}><Text style={[type.caption, { flex: 1, color: colors.black }]}>예상 시간</Text><Text style={type.bodyMedium}>{est}시간</Text></View>
          <Slider value={est} min={0.5} max={30} onChange={setEst} />
          <Text style={[type.caption, { color: colors.blue }]}>내 속도 ×{paceFor(/레포트/.test(title) ? '레포트' : '과제', pace).toFixed(1)} 를 곱해서 계산해요</Text>
        </View> : !allDay ? <View style={{ marginTop: 22 }}>
          <View style={{ flexDirection: 'row' }}><Text style={[type.caption, { flex: 1, color: colors.black }]}>걸리는 시간</Text><Text style={type.bodyMedium}>{len}시간 · {from} - {to}</Text></View>
          <Slider value={len} min={0.5} max={12} onChange={setLen} />
        </View> : null}
        {!allDay ? <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
          {(['must', 'flexible'] as Importance[]).map(k => (
            <Pressable key={k} onPress={() => setImp(k)} style={[st.imp, imp === k ? { backgroundColor: colors.black, borderColor: colors.mintLight } : null]}>
              <View style={{ height: 70, overflow: 'hidden', alignItems: 'center' }}><DominoArt type={k === 'must' ? 'penguin' : 'clover'} width={56} id={`imp${k}`} /></View>
              <Text style={[type.bodyMedium, { color: imp === k ? colors.white : colors.black }]}>{k === 'must' ? '꼭' : '옮길 수 있음'}</Text>
              <Text style={[type.tiny, { color: imp === k ? colors.mintLight : colors.gray }]}>{k === 'must' ? '옮기지 않아요' : '기본 값'}</Text>
            </Pressable>
          ))}
        </View> : null}
      </ScrollView>
    </Screen>
  );
}

// 날짜 팝업 (위험한 날 · 빠듯한 날 표시)
function DatePopover({ value, onPick, risks }: { value: string; onPick: (d: string) => void; risks: Record<string, string> }) {
  const v = info(value); const [ym, setYm] = useState({ y: v.y, m: v.m });
  const first = firstWeekday(ym.y, ym.m), n = daysInMonth(ym.y, ym.m);
  const cells = [...Array(first).fill(0), ...Array.from({ length: n }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(0);
  const mv = (d: number) => { let m = ym.m + d, y = ym.y; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } setYm({ y, m }); };
  return (
    <View style={st.popover}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Pressable hitSlop={10} onPress={() => mv(-1)}><Chevron dir="left" size={12} /></Pressable>
        <Text style={type.bodyMedium}>{ym.y}년 {ym.m}월</Text>
        <Pressable hitSlop={10} onPress={() => mv(1)}><Chevron size={12} /></Pressable>
      </View>
      <View style={{ flexDirection: 'row' }}>{WD.map((d, i) => <Text key={d} style={[type.tiny, { flex: 1, textAlign: 'center', color: i === 0 ? colors.magenta : colors.gray }]}>{d}</Text>)}</View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {cells.slice(r * 7, r * 7 + 7).map((d, c) => {
            if (!d) return <View key={c} style={{ flex: 1, height: 38 }} />;
            const date = ymd(ym.y, ym.m, d); const sel = date === value; const r0 = risks[date];
            return (
              <Pressable key={c} onPress={() => onPick(date)} style={{ flex: 1, height: 38, alignItems: 'center', justifyContent: 'center' }}>
                <View style={[{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, sel && { backgroundColor: colors.black, borderWidth: 1, borderColor: colors.mintLight }]}>
                  <Text style={{ fontFamily: sel ? fonts.semibold : fonts.regular, fontSize: 13, color: sel ? colors.mint : c === 0 ? colors.magenta : colors.black }}>{d}</Text>
                </View>
                {r0 === 'danger' ? <View style={st.riskIcon}><DangerStar size={8} /></View> : r0 === 'tight' ? <View style={st.riskIcon}><TightStar size={8} /></View> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><DangerStar size={9} /><Text style={type.tiny}>위험한 날</Text></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><TightStar size={9} /><Text style={type.tiny}>빠듯한 날</Text></View>
      </View>
    </View>
  );
}

// 시간 팝업 (시작/끝 휠)
function TimePopover({ from, len, onChange, onClose, task }: { from: string; len: number; onChange: (f: string, l: number) => void; onClose: () => void; task?: boolean }) {
  const [side, setSide] = useState<'start' | 'end'>('start');
  const startM = toMin(from), endM = startM + Math.round(len * 60);
  const cur = side === 'start' ? startM : endM;
  const set = (m: number) => {
    m = ((m % 1440) + 1440) % 1440;
    if (side === 'start') onChange(fromMin(m), len);
    else { let l = (m - startM) / 60; if (l <= 0) l += 24; onChange(from, Math.round(l * 2) / 2); }
  };
  const h = Math.floor(cur / 60), mi = cur % 60;
  const Col = ({ items, idx, onPick, w }: { items: string[]; idx: number; onPick: (i: number) => void; w: number }) => (
    <View style={{ width: w, alignItems: 'center' }}>
      {[-2, -1, 0, 1, 2].map(o => { const k = (idx + o + items.length) % items.length; return (
        <Pressable key={o} onPress={() => onPick(k)} style={{ height: o === 0 ? 36 : 24, justifyContent: 'center' }}>
          <Text style={{ fontFamily: o === 0 ? fonts.semibold : fonts.regular, fontSize: o === 0 ? 17 : 13, color: colors.black, opacity: [0.2, 0.4, 1, 0.4, 0.2][o + 2] }}>{items[k]}</Text>
        </Pressable>); })}
    </View>
  );
  const hours12 = Array.from({ length: 12 }, (_, i) => String(i === 0 ? 12 : i));
  const mins = ['00', '10', '20', '30', '40', '50'];
  return (
    <View style={[st.popover, { marginLeft: 'auto', width: 240 }]}>
      <View style={{ flexDirection: 'row', marginBottom: 10 }}>
        <Text style={[type.tiny, { flex: 1 }]}>{task ? `마감 ${from}` : `시작 ${from}  →  끝 ${fromMin(endM)}`}</Text>
        {!task ? <Text style={[type.tiny, { color: colors.mint, fontFamily: fonts.semibold }]}>{len}시간</Text> : null}
      </View>
      {!task ? <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
        {(['start', 'end'] as const).map(s => <Pressable key={s} onPress={() => setSide(s)} style={[st.seg, side === s && { backgroundColor: colors.black, borderColor: colors.mintLight }]}><Text style={{ fontFamily: fonts.medium, fontSize: 12, color: side === s ? colors.mint : colors.black }}>{s === 'start' ? '시작' : '끝'}</Text></Pressable>)}
      </View> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
        <View style={st.band} />
        <Col w={70} items={['오전', '오후']} idx={h >= 12 ? 1 : 0} onPick={k => set((k === 1 ? (h % 12) + 12 : h % 12) * 60 + mi)} />
        <Col w={50} items={hours12} idx={h % 12} onPick={k => set(((h >= 12 ? 12 : 0) + k) * 60 + mi)} />
        <Text style={{ fontFamily: fonts.semibold, fontSize: 17, alignSelf: 'center' }}>:</Text>
        <Col w={50} items={mins} idx={Math.round(mi / 10) % 6} onPick={k => set(h * 60 + k * 10)} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 8 }}>
        <Pressable onPress={onClose}><Text style={type.caption}>취소</Text></Pressable>
        <Pressable onPress={onClose}><Text style={[type.caption, { color: colors.black, fontFamily: fonts.semibold }]}>확인</Text></Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(17,17,17,0.1)', ...shadow },
  input: { borderBottomWidth: 1, borderBottomColor: colors.black, fontFamily: fonts.medium, fontSize: 18, paddingVertical: 6, color: colors.black },
  active: { borderBottomColor: colors.mint, borderBottomWidth: 2 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', marginTop: 20, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.gray2 },
  imp: { flex: 1, height: 140, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 14, gap: 2, overflow: 'hidden', ...shadow },
  popover: { marginTop: 10, backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.black, padding: 14, shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 10 },
  riskIcon: { position: 'absolute', bottom: 0 },
  seg: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: '#D6D4CD', backgroundColor: colors.white },
  band: { position: 'absolute', left: 0, right: 0, top: 48, height: 36, borderRadius: 10, backgroundColor: '#F2F2EF' },
});
