// D 새 일정: 종류 · 색 · 이름 · 날짜(달력 팝업) · 시간(휠 팝업) · 하루 종일 · 걸리는 시간 · 중요도
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, FieldLabel, Hero, Pill, Screen, Slider, Toggle, TopBar, useTopInset } from '../components/ui';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';
import { DangerStar8, SH, TightStar4 } from '../components/fig';
import { Chevron, DangerStar, TightStar } from '../components/icons';
import { DominoArt } from '../components/Domino';
import { WheelCol } from '../components/Wheel';
import { colors, fonts, SCREEN_PAD, shadow, type, userColors } from '../theme';
import { newId, useApp } from '../state/AppState';
import type { Importance, Kind } from '../data/types';
import { addDays, daysInMonth, firstWeekday, info, pad, WD, ymd } from '../lib/time';
import { demoAddPreset } from '../data/sample';
import { riskByDate, paceFor } from '../lib/chain';

type Chip = 'assignment' | 'work' | 'appointment' | 'chore' | 'goal';
const CHIPS: { k: Chip; label: string }[] = [{ k: 'assignment', label: '과제' }, { k: 'work', label: '알바' }, { k: 'appointment', label: '약속' }, { k: 'chore', label: '기타' }, { k: 'goal', label: '목표' }];
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fromMin = (m: number) => `${pad(Math.floor((m % 1440) / 60))}:${pad(m % 60)}`;

export function AddEventScreen({ date, editId }: { date?: string; editId?: string }) {
  const { submitEvent, demo, today, statuses, pace, navigate, events, updateEvent, back, showToast } = useApp();
  // 수정: 상세에서 '수정하기'를 누르면 이름·항목이 그대로 채워진 채로 열려요
  const ed = editId ? events.find(e => e.id === editId) : undefined;
  const edAt = ed ? (ed.start ?? ed.deadline ?? (ed.date ? `${ed.date}T19:00` : undefined)) : undefined;
  const preset = demo && !date && !ed ? demoAddPreset : undefined;
  const [kind, setKind] = useState<Chip>(ed ? ((['assignment', 'work', 'appointment', 'chore'].includes(ed.kind) ? ed.kind : 'chore') as Chip) : preset?.kind ?? 'appointment');
  const [color, setColor] = useState(ed?.color ?? colors.mint);
  const [title, setTitle] = useState(ed?.title ?? preset?.title ?? '');
  const [day, setDay] = useState(edAt ? edAt.slice(0, 10) : preset?.date ?? date ?? today);
  const [from, setFrom] = useState(edAt ? edAt.slice(11, 16) : preset?.from ?? '19:00');
  const [len, setLen] = useState(ed?.start && ed.end ? (new Date(ed.end + ':00Z').getTime() - new Date(ed.start + ':00Z').getTime()) / 3_600_000 : preset ? (toMin(preset.to) - toMin(preset.from)) / 60 : 2);
  const [allDay, setAllDay] = useState(!!ed?.allDay);
  const [imp, setImp] = useState<Importance>(ed?.importance ?? 'flexible');
  const [est, setEst] = useState(ed?.estimate ?? 4);
  const [pop, setPop] = useState<'date' | 'time' | null>(null);
  const [err, setErr] = useState('');
  const to = fromMin(toMin(from) + Math.round(len * 60));
  const isTask = kind === 'assignment';
  const pick = (k: Chip) => { if (k === 'goal') { navigate({ name: 'goals' }); return; } setKind(k); setImp(k === 'assignment' || k === 'work' ? 'must' : 'flexible'); if (k === 'assignment') setAllDay(false); };
  const save = () => {
    if (!title.trim()) { setErr('이름을 입력해 주세요'); return; }
    const base = { title: title.trim(), kind: kind as Kind, importance: imp, color };
    if (ed) {
      const end = toMin(from) + Math.round(len * 60); const endDate = end >= 1440 ? addDays(day, 1) : day;
      const next = isTask ? { ...ed, ...base, deadline: `${day}T${from}`, estimate: est, start: undefined, end: undefined, allDay: undefined, date: undefined }
        : allDay ? { ...ed, ...base, allDay: true, date: day, start: undefined, end: undefined, deadline: undefined }
        : { ...ed, ...base, allDay: undefined, date: undefined, deadline: undefined, start: `${day}T${from}`, end: `${endDate}T${fromMin(end)}` };
      updateEvent(next as any); back(); showToast({ message: `${next.title} 수정했어요` }); return;
    }
    if (isTask) submitEvent({ ...base, deadline: `${day}T${from}`, estimate: est, progress: 0, taskType: /레포트|보고서/.test(title) ? '레포트' : /발표/.test(title) ? '발표 준비' : '과제' });
    else if (allDay) submitEvent({ ...base, allDay: true, date: day });
    else {
      const end = toMin(from) + Math.round(len * 60);
      const endDate = end >= 1440 ? addDays(day, 1) : day;
      submitEvent({ ...base, start: `${day}T${from}`, end: `${endDate}T${fromMin(end)}` });
    }
  };
  const di = info(day);
  const [rowY, setRowY] = useState(0); const [wrapY, setWrapY] = useState(0);
  const topInset = useTopInset();
  return (
    <Screen style={{ paddingTop: 0, paddingHorizontal: 0 }} footer={<Button label="저장" onPress={save} />}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 30, paddingTop: topInset, paddingHorizontal: SCREEN_PAD }}>
        <TopBar />
        <View style={{ paddingLeft: 6 }}>
          <Hero label={ed ? 'EDIT' : 'NEW'} title={ed ? '일정 수정' : '새 일정'} style={{ marginBottom: 34, marginLeft: -2 }} />
          <View style={{ flexDirection: 'row', gap: 9 }}>{CHIPS.map(c => <Pill key={c.k} label={c.label} selected={kind === c.k} onPress={() => pick(c.k)} />)}</View>
          {!isTask ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, marginTop: 17 }}>
            <Text style={{ fontFamily: fonts.light, fontSize: 14, color: '#000', marginLeft: 3, marginRight: 2 }}>색상</Text>
            {userColors.slice(0, 3).map(c => <Pressable key={c} onPress={() => setColor(c)} accessibilityLabel="색 선택" style={[st.swatch, { backgroundColor: c === colors.black ? '#000' : c }, color === c ? ({ borderColor: 'rgba(168,255,246,0.1)', boxShadow: SH.chipOn } as any) : ({ boxShadow: SH.chip } as any)]} />)}
          </View> : null}
          <View style={{ paddingHorizontal: 4 }} onLayout={e => setWrapY(e.nativeEvent.layout.y)}>
            <View style={{ marginTop: 34 }}>
              <FieldLabel>이름</FieldLabel>
              <TextInput value={title} onChangeText={t => { setTitle(t); setErr(''); }} placeholder={isTask ? '예: 디자인사 레포트' : kind === 'chore' ? '예: 엄마 생일' : '예: 친구 약속'} placeholderTextColor="rgba(0,0,0,0.3)" style={st.input} />
              {err ? <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.magenta, marginTop: 4 }}>{err}</Text> : null}
            </View>
            <View onLayout={e => setRowY(e.nativeEvent.layout.y + e.nativeEvent.layout.height)} style={{ flexDirection: 'row', gap: 16, marginTop: 17 }}>
              <Pressable style={{ flex: 1 }} onPress={() => setPop(pop === 'date' ? null : 'date')}>
                <FieldLabel>{isTask ? '마감 날짜' : '날짜'}</FieldLabel>
                <Text style={[st.input, pop === 'date' && st.active]}>{`${pad(di.m)}.${pad(di.d)} (${WD[di.wd]})`}</Text>
              </Pressable>
              {!allDay ? <Pressable style={{ flex: 1 }} onPress={() => setPop(pop === 'time' ? null : 'time')}>
                <FieldLabel>{isTask ? '마감 시간' : '시간'}</FieldLabel>
                <Text style={[st.input, pop === 'time' && st.active]}>{isTask ? from : `${from} - ${to}`}</Text>
              </Pressable> : <View style={{ flex: 1 }} />}
            </View>
            {!isTask ? <View style={st.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: '#000' }}>하루 종일</Text>
                <Text style={{ fontFamily: fonts.light, fontSize: 14, lineHeight: 17, color: 'rgba(0,0,0,0.5)', marginTop: 7 }}>생일 · 기념일처럼 날짜만 기록해요{'\n'}남은 시간 계산에는 포함되지 않아요</Text>
              </View>
              <View style={{ marginTop: 27 }}><Toggle value={allDay} onChange={setAllDay} /></View>
            </View> : null}
            {isTask ? <View style={{ marginTop: 28 }}>
              <View style={{ flexDirection: 'row' }}><Text style={{ flex: 1, fontFamily: fonts.light, fontSize: 14, color: '#000' }}>예상 시간</Text><Text style={{ fontFamily: fonts.medium, fontSize: 15, color: '#000' }}>{est}시간</Text></View>
              <View style={{ marginTop: 10 }}><Slider value={est} min={0.5} max={30} onChange={setEst} /></View>
              <Text style={{ fontFamily: fonts.light, fontSize: 13, color: colors.blue, marginTop: 4 }}>내 속도 ×{paceFor(/레포트/.test(title) ? '레포트' : '과제', pace).toFixed(1)} 를 곱해서 계산해요</Text>
            </View> : !allDay ? <View style={{ marginTop: 28 }}>
              <View style={{ flexDirection: 'row' }}><Text style={{ flex: 1, fontFamily: fonts.light, fontSize: 14, color: '#000' }}>걸리는 시간</Text><Text style={{ fontFamily: fonts.medium, fontSize: 15, color: '#000' }}>{len}시간 · {from} - {to}</Text></View>
              <View style={{ marginTop: 10 }}><Slider value={len} min={0.5} max={12} onChange={setLen} /></View>
            </View> : null}
          </View>
          {!allDay ? <View style={{ flexDirection: 'row', gap: 15, marginTop: 30, marginLeft: -8 }}>
            {(['must', 'flexible'] as Importance[]).map(k => <ImpCard key={k} k={k} on={imp === k} onPress={() => setImp(k)} />)}
          </View> : null}
          {pop === 'date' ? <View style={{ position: 'absolute', top: wrapY + rowY + 17, left: -6, right: -6 }}><DatePopover value={day} onPick={d => { setDay(d); setPop(null); }} risks={riskByDate(statuses)} /></View> : null}
          {pop === 'time' ? <View style={{ position: 'absolute', top: wrapY + rowY + 17, right: -6, width: 230 }}><TimePopover from={from} len={isTask ? 0 : len} onChange={(f, l) => { setFrom(f); if (!isTask) setLen(l); }} onClose={() => setPop(null)} task={isTask} /></View> : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

// 중요도 카드 (피그마 Rectangle 97/98 + Mask group)
function ImpCard({ k, on, onPress }: { k: Importance; on: boolean; onPress: () => void }) {
  return (
    // 테두리 두께를 선택 전후 똑같이(1.5) 둬서 안쪽 그림 크기가 바뀌지 않아요
    <Pressable onPress={onPress} style={[st.imp, { borderWidth: 1.5 }, on ? ({ backgroundColor: '#111111', borderColor: '#0BD4C0', boxShadow: SH.impOn } as any) : ({ backgroundColor: '#FBFBFB', borderColor: 'rgba(17,17,17,0.07)', boxShadow: SH.chip } as any)]}>
      {k === 'must' ? (
        <Svg width={161} height={139} viewBox="0 0 161 139" style={{ position: 'absolute', left: -1.5, top: -1.5 }}>
          <Ellipse cx={81.24} cy={-0.55} rx={72.87} ry={68.32} fill="#0BD4C0" />
          {/* 아래 반원: 선택 전 검정 → 선택하면 흰색 */}
          <Ellipse cx={81.24} cy={137.18} rx={72.87} ry={68.32} fill={on ? '#FFFFFF' : '#111111'} />
          <Rect x={34.96} y={11.56} width={24.05} height={10.57} rx={3.31} fill="#111111" />
          <Rect x={84.88} y={11.56} width={24.05} height={10.57} rx={3.31} fill="#111111" />
        </Svg>
      ) : (
        <Svg width={161} height={139} viewBox="14 0 161 139" style={{ position: 'absolute', left: -1.5, top: -1.5 }}>
          <Path d="M137.483 61.9101C137.483 85.6087 118.272 104.82 94.573 104.82C70.8744 104.82 51.6629 85.6087 51.6629 61.9101C51.6629 38.2115 70.8744 19 94.573 19C118.272 19 137.483 38.2115 137.483 61.9101Z" fill="#0BD4C0" />
          <Path d="M137.483 166.09C137.483 189.788 118.272 209 94.573 209C70.8744 209 51.6629 189.788 51.6629 166.09C51.6629 142.391 70.8744 123.18 94.573 123.18C118.272 123.18 137.483 142.391 137.483 166.09Z" fill="#0BD4C0" />
          <Path d="M147.09 156.91C123.391 156.91 104.18 137.699 104.18 114C104.18 90.3014 123.391 71.0899 147.09 71.0899C170.788 71.0899 190 90.3014 190 114C190 137.699 170.788 156.91 147.09 156.91Z" fill="#0BD4C0" />
          <Path d="M42.9101 156.91C19.2115 156.91 0 137.699 0 114C0 90.3014 19.2115 71.0899 42.9101 71.0899C66.6087 71.0899 85.8202 90.3014 85.8202 114C85.8202 137.699 66.6087 156.91 42.9101 156.91Z" fill="#0BD4C0" />
          <Path d="M59.7753 79.2022H129.371V148.798H59.7753V79.2022Z" fill="#0BD4C0" />
        </Svg>
      )}
      {k === 'must' ? (
        <View style={{ position: 'absolute', top: 76.5, left: -1.5, right: -1.5, alignItems: 'center' }}>
          <Text style={{ fontFamily: fonts.title, fontSize: 20, color: on ? '#111' : '#fff' }}>꼭</Text>
          <Text style={{ fontFamily: fonts.light, fontSize: 14.45, color: on ? '#111' : '#fff', marginTop: 2 }}>옮기지 않아요</Text>
        </View>
      ) : (
        <View style={{ position: 'absolute', top: 89.5, left: -1.5, right: -1.5, alignItems: 'center' }}>
          <Text style={{ fontFamily: fonts.title, fontSize: 13, color: '#000' }}>옮길 수 있음</Text>
          <Text style={{ fontFamily: fonts.light, fontSize: 14, color: '#000', marginTop: 3 }}>기본 값</Text>
        </View>
      )}
    </Pressable>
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
        <Pressable hitSlop={10} onPress={() => mv(-1)}><Text style={{ fontFamily: fonts.regular, fontSize: 18, color: '#111' }}>‹</Text></Pressable>
        <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: '#111' }}>{ym.y}년 {ym.m}월</Text>
        <Pressable hitSlop={10} onPress={() => mv(1)}><Text style={{ fontFamily: fonts.regular, fontSize: 18, color: '#111' }}>›</Text></Pressable>
      </View>
      <View style={{ flexDirection: 'row', marginBottom: 2 }}>{WD.map((d, i) => <Text key={d} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.regular, fontSize: 11, color: i === 0 ? colors.magenta : '#8A8880' }}>{d}</Text>)}</View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {cells.slice(r * 7, r * 7 + 7).map((d, c) => {
            if (!d) return <View key={c} style={{ flex: 1, height: 38 }} />;
            const date = ymd(ym.y, ym.m, d); const sel = date === value; const r0 = risks[date];
            return (
              <Pressable key={c} onPress={() => onPick(date)} style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                <View style={[{ width: 40, height: 38, borderRadius: 19, alignItems: 'center', paddingTop: r0 ? 6 : 9 }, sel && ({ backgroundColor: '#111', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)', boxShadow: SH.chipOn } as any)]}>
                  <Text style={{ fontFamily: sel ? fonts.medium : fonts.regular, fontSize: 13, lineHeight: 16, color: sel ? colors.mint : c === 0 ? colors.magenta : '#111' }}>{d}</Text>
                  {r0 === 'danger' ? <View style={{ marginTop: 1 }}><DangerStar8 size={9} /></View> : r0 === 'tight' ? <View style={{ marginTop: 1 }}><TightStar4 size={9} color={sel ? colors.mint : '#111'} /></View> : null}
                </View>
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
  const Col = WheelCol;
  const hours12 = Array.from({ length: 12 }, (_, i) => String(i === 0 ? 12 : i));
  const mins = ['00', '10', '20', '30', '40', '50'];
  return (
    <View style={[st.popover, { padding: 17 }]}>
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
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  input: { borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.5)', fontFamily: fonts.medium, fontSize: 18, lineHeight: 22, paddingBottom: 4, paddingTop: 0, color: '#000' },
  active: { borderBottomColor: colors.mint, borderBottomWidth: 2 },
  toggleRow: { flexDirection: 'row', marginTop: 30, paddingBottom: 18, borderBottomWidth: 0.5, borderBottomColor: 'rgba(0,0,0,0.3)' },
  imp: { width: 161, height: 139, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', overflow: 'hidden' },
  popover: { backgroundColor: '#FBFBFB', borderRadius: 18, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', padding: 17, boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 4px 12px rgba(0,0,0,0.10), 0px 16px 32px rgba(0,0,0,0.14)', zIndex: 20 } as any,
  riskIcon: { position: 'absolute', bottom: 0 },
  seg: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: '#D6D4CD', backgroundColor: colors.white },
  band: { position: 'absolute', left: 0, right: 0, top: 48, height: 36, borderRadius: 10, backgroundColor: '#F2F2EF' },
});
