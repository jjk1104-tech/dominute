// B 시간표 가져오기: 방법 고르기 → 텍스트 붙여넣기/직접 입력 → 읽는 중(스캔) → 결과 → 등록 완료
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { Button, Card, Divider, Hero, Pill, Screen, Sheet, TextLink, TopBar, FieldLabel } from '../components/ui';
import { Chevron } from '../components/icons';
import { DominoArt, DominoType } from '../components/Domino';
import { colors, fonts, shadow, type } from '../theme';
import { ParsedClass, useApp } from '../state/AppState';
import { WD } from '../lib/time';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const dayIdx = (c: string) => WD.indexOf(c); // 일=0 … 토=6

// "디자인사 월수 13:00-14:15 인문관 301" 같은 줄을 읽어요
export function parseTimetable(text: string): ParsedClass[] {
  const out: ParsedClass[] = [];
  for (const raw of text.split(/\n+/)) {
    const line = raw.trim(); if (!line) continue;
    const m = line.match(/^(.+?)\s+([월화수목금토일](?:[\s,·/]*[월화수목금토일])*)\s*(\d{1,2}[:.]\d{2})\s*[-~–]\s*(\d{1,2}[:.]\d{2})\s*(.*)$/);
    if (!m) continue;
    const norm = (t: string) => { const [h, mi] = t.replace('.', ':').split(':'); return `${h.padStart(2, '0')}:${mi}`; };
    out.push({ title: m[1].trim(), days: [...m[2].replace(/[\s,·/]/g, '')].map(dayIdx), from: norm(m[3]), to: norm(m[4]), place: m[5].trim() || undefined });
  }
  return out;
}
const SAMPLE_TEXT = '타이포그래피 수 09:00-11:00 A301\nUX 리서치 수 15:00-17:00 C110\n편집디자인 목 09:00-12:00 B204\n타이포그래피 금 10:30-12:30 A301\n디자인 세미나 금 13:00-16:00 인문관 105';

// ── B-01 방법 고르기 ──
export function TimetableImportScreen() {
  const { navigate, reset, showToast, demo, setParsed, canGoBack } = useApp();
  const Item = ({ icon, title, sub, onPress, rec }: { icon: React.ReactNode; title: string; sub: string; onPress: () => void; rec?: boolean }) => (
    <Pressable onPress={onPress} style={[st.method, { backgroundColor: rec ? colors.mint : '#FBFBFB', boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any]}>
      <View style={st.methodIcon}>{icon}</View>
      <View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.bold, fontSize: 19, lineHeight: 27, color: '#111' }}>{title}</Text><Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: '#111' }}>{sub}</Text></View>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 29, color: '#111', marginTop: -4 }}>›</Text>
    </Pressable>
  );
  const shot = () => {
    if (demo) { setParsed(parseTimetable(SAMPLE_TEXT)); navigate({ name: 'ttScan' }); }
    else showToast({ message: '스크린샷 인식은 준비 중이에요 · 텍스트 붙여넣기를 써 주세요' });
  };
  return (
    <Screen footer={<Button label="시간표 등록 건너뛰기" onPress={() => reset({ name: 'calendar' })} />}>
      <TopBar showBack={canGoBack} />
      <Hero label="TIMETABLE" title="시간표 가져오기" />
      <View style={{ gap: 22, marginTop: 40 }}>
        <View style={st.recTag}><Text style={{ fontFamily: fonts.bold, fontSize: 11, color: colors.black }}>추천</Text></View>
        <Item rec icon={<Glyph d="M4 6h16v12H4z M8 10a1.5 1.5 0 1 0 0.01 0 M4 16l5-4 4 3 3-2 4 3" />} title="스크린샷" sub="시간표 캡처 한 장이면 끝" onPress={shot} />
        <Item icon={<Glyph d="M5 7h14 M5 11h14 M5 15h9" />} title="텍스트 붙여넣기" sub="복사한 글자 그대로" onPress={() => navigate({ name: 'ttPaste' })} />
        <Item icon={<Glyph d="M7 4h7l4 4v12H7z M14 4v4h4" />} title="파일" sub="CSV · ICS" onPress={() => showToast({ message: '파일 가져오기는 준비 중이에요' })} />
        <Item icon={<Glyph d="M5 5h6v6H5z M13 5h6v6h-6z M5 13h6v6H5z M16 13v6 M13 16h6" />} title="직접 입력" sub="하나씩 넣기" onPress={() => { setParsed([]); navigate({ name: 'ttResult' }); }} />
      </View>
    </Screen>
  );
}
const Glyph = ({ d }: { d: string }) => <Svg width={22} height={22} viewBox="0 0 24 24"><Path d={d} stroke={colors.black} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;

// ── B-02 텍스트 붙여넣기 ──
export function TimetablePasteScreen() {
  const { navigate, setParsed, demo, back } = useApp();
  const [text, setText] = useState(demo ? SAMPLE_TEXT : '');
  const [err, setErr] = useState('');
  const [help, setHelp] = useState(false);
  const go = () => { const p = parseTimetable(text); if (!p.length) { setErr('수업을 찾지 못했어요. 한 줄에 "과목 요일 시간" 형식으로 넣어 주세요'); return; } setParsed(p); navigate({ name: 'ttScan' }); };
  return (
    <Screen scroll footer={<Button label="수업 확인하기" onPress={go} />}>
      <TopBar />
      <Pressable onPress={back}><Text style={[type.small, { marginBottom: 16 }]}>‹ 다른 방법 선택</Text></Pressable>
      <Text style={[type.hero, { fontSize: 28, lineHeight: 38 }]}>시간표를 붙여넣어 주세요</Text>
      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, marginBottom: 20 }]}>
        <Text style={type.caption}>한 줄에 수업 하나씩, 형식은 자유롭게 써도 돼요.</Text>
        <Pressable onPress={() => setHelp(!help)} style={st.q}><Text style={{ fontSize: 11, fontFamily: fonts.bold }}>?</Text></Pressable>
      </View>
      {help ? <Card style={{ marginBottom: 12, paddingVertical: 12 }}><Text style={type.caption}>예시{'\n'}디자인사 월 13:00-15:00 인문관 301{'\n'}영어회화 월수 15:00-16:15</Text></Card> : null}
      <TextInput value={text} onChangeText={t => { setText(t); setErr(''); }} multiline placeholder="텍스트 입력" placeholderTextColor={colors.gray}
        style={st.paste} />
      {err ? <Text style={[type.caption, { color: colors.magenta, marginTop: 8 }]}>{err}</Text> : null}
    </Screen>
  );
}

// ── B-03 읽는 중 (로딩: 스캔 선 반복, 블록 색이 바뀜) ──
export function TimetableScanScreen() {
  const { reset, parsed } = useApp();
  const y = useRef(new Animated.Value(0)).current;
  const [step, setStep] = useState(0);
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(y, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
      Animated.timing(y, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
    ]));
    loop.start();
    const ts = [setTimeout(() => setStep(1), 700), setTimeout(() => setStep(2), 1500), setTimeout(() => setStep(3), 2300), setTimeout(() => reset([{ name: 'ttImport' }, { name: 'ttResult' }]), 2700)];
    return () => { loop.stop(); ts.forEach(clearTimeout); };
  }, []);
  const H = 239;
  const top = y.interpolate({ inputRange: [0, 1], outputRange: [0, H] });
  const steps = ['격자 찾기', '글자 인식', '요일 · 시간 맞추기'];
  return (
    <Screen footer={<Button label="취소" onPress={() => reset({ name: 'ttImport' })} />}>
      <TopBar />
      <View style={[st.scanCard, { height: H }]}>
        <MiniGrid classes={parsed} />
        <Animated.View style={[StyleSheet.absoluteFill, { top, bottom: undefined, height: Animated.subtract(H, top) as any, overflow: 'hidden' }]} pointerEvents="none">
          <Animated.View style={{ marginTop: Animated.multiply(top, -1) as any }}><MiniGrid classes={parsed} colored /></Animated.View>
        </Animated.View>
        <Animated.View style={[st.scanLine, { top }]} />
      </View>
      <Text style={[type.title, { textAlign: 'center', marginTop: 28 }]}>시간표를 읽고 있어요</Text>
      <Text style={[type.small, { textAlign: 'center', marginTop: 8, marginBottom: 24 }]}>강의명 · 요일 · 시간 · 강의실을 찾는 중</Text>
      {steps.map((s, i) => (
        <View key={s} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 18 }}>
          <Text style={[type.caption, { flex: 1 }]}>{s}</Text>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: step > i ? colors.mint : 'transparent', marginRight: 60 }} />
          <Text style={[type.caption, { color: step > i ? colors.black : colors.gray, width: 50, textAlign: 'right' }]}>{step > i ? '완료' : step === i ? '진행 중' : '대기'}</Text>
        </View>
      ))}
    </Screen>
  );
}

// 미니 시간표 (월~금, 9~16시)
const BLOCKS: DominoType[] = ['clover', 'face', 'penguin', 'star', 'spark'];
function MiniGrid({ classes, colored }: { classes: ParsedClass[]; colored?: boolean }) {
  const colW = 51, top = 30, rowH = 24.5, left = 34;
  return (
    <View style={{ width: '100%', height: '100%', backgroundColor: colors.white }}>
      {['월', '화', '수', '목', '금'].map((d, i) => <Text key={d} style={[type.caption, { position: 'absolute', left: left + i * colW + 20, top: 10 }]}>{d}</Text>)}
      {[9, 10, 11, 12, 13, 14, 15, 16].map((h, i) => (
        <View key={h} style={{ position: 'absolute', left: 8, right: 8, top: top + i * rowH, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[type.tiny, { width: 22, color: '#7E7BC8' }]}>{h}</Text><View style={{ flex: 1, height: 1, backgroundColor: '#EEEDEA' }} />
        </View>
      ))}
      {classes.flatMap((c, ci) => c.days.filter(d => d >= 1 && d <= 5).map(d => {
        const [fh, fm] = c.from.split(':').map(Number); const [th, tm] = c.to.split(':').map(Number);
        const y0 = top + (fh + fm / 60 - 9) * rowH, y1 = top + (th + tm / 60 - 9) * rowH; if (y0 > 220) return null;
        return (
          <View key={`${ci}-${d}`} style={{ position: 'absolute', left: left + (d - 1) * colW + 4, top: y0, width: colW - 6, height: Math.min(220, y1) - y0, overflow: 'hidden', borderRadius: 4 }}>
            {colored ? <DominoArt type={BLOCKS[ci % 5]} width={colW - 6} id={`mg${ci}${d}`} /> : <View style={{ flex: 1, backgroundColor: ci % 2 ? '#7EF3E5' : '#B9C6C4' }} />}
          </View>
        );
      }))}
    </View>
  );
}

// ── B-04 결과 ──
export function TimetableResultScreen() {
  const { parsed, setParsed, navigate, registerClasses, back, settings } = useApp();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: '', days: [1], from: '09:00', to: '10:30', place: '' });
  const add = () => { if (!f.title.trim()) return; setParsed([...parsed, { title: f.title.trim(), days: f.days, from: f.from, to: f.to, place: f.place || undefined }]); setOpen(false); setF({ title: '', days: [1], from: '09:00', to: '10:30', place: '' }); };
  return (
    <Screen scroll footer={<Button label={parsed.length ? `${parsed.length}개 수업 등록하기` : '수업을 추가해 주세요'} disabled={!parsed.length} onPress={() => { registerClasses(parsed); navigate({ name: 'ttDone' }); }} />}>
      <TopBar />
      <Pressable onPress={back}><Text style={[type.small, { marginBottom: 14 }]}>‹ 다른 방법 선택</Text></Pressable>
      <Card style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, marginBottom: 22 }}>
        <View style={{ flex: 1 }}><Text style={type.caption}>학기 기간</Text><Text style={type.bodyMedium}>{settings.semester} · 16주</Text></View>
      </Card>
      <Text style={[type.hero, { fontSize: 24, lineHeight: 32, marginBottom: 16 }]}>{parsed.length ? `수업 ${parsed.length}개를 찾았어요` : '수업을 직접 넣어 주세요'}</Text>
      <Button kind="mint" label="+ 수업 추가" onPress={() => setOpen(true)} style={{ marginBottom: 16 }} />
      {parsed.length ? <View style={[st.scanCard, { height: 239, marginBottom: 20 }]}><MiniGrid classes={parsed} colored /></View> : null}
      {parsed.map((c, i) => (
        <View key={i}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={type.bodyMedium}>{c.title}</Text>
              <Text style={type.caption}>{c.days.map(d => WD[d]).join(' ')} {c.from}–{c.to}{c.place ? ` · ${c.place}` : ''}</Text>
            </View>
            <Pill small label="삭제" onPress={() => setParsed(parsed.filter((_, k) => k !== i))} />
          </View>
          <Divider style={{ opacity: 0.15 }} />
        </View>
      ))}
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Text style={[type.hero, { fontSize: 26 }]}>수업 추가</Text>
        <View style={{ marginTop: 18, gap: 14 }}>
          <View><FieldLabel>강의명</FieldLabel><TextInput value={f.title} onChangeText={t => setF({ ...f, title: t })} placeholder="예: 영어회화" style={st.input} /></View>
          <View><FieldLabel>요일</FieldLabel>
            <View style={{ flexDirection: 'row', gap: 6 }}>{DAYS.map(d => { const k = dayIdx(d); const on = f.days.includes(k); return <Pill key={d} small selected={on} label={d} onPress={() => setF({ ...f, days: on ? f.days.filter(x => x !== k) : [...f.days, k] })} />; })}</View>
          </View>
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <View style={{ flex: 1 }}><FieldLabel>시작</FieldLabel><TextInput value={f.from} onChangeText={t => setF({ ...f, from: t })} style={st.input} /></View>
            <View style={{ flex: 1 }}><FieldLabel>끝</FieldLabel><TextInput value={f.to} onChangeText={t => setF({ ...f, to: t })} style={st.input} /></View>
          </View>
          <View><FieldLabel>강의실 (선택)</FieldLabel><TextInput value={f.place} onChangeText={t => setF({ ...f, place: t })} placeholder="예: 인문관 105" style={st.input} /></View>
          <Button label="저장" onPress={add} />
        </View>
      </Sheet>
    </Screen>
  );
}

// ── B-05 등록 완료 ──
export function TimetableDoneScreen() {
  const { reset, today, parsed, settings } = useApp();
  return (
    <Screen footer={<><Button kind="mint" label="오늘 일정 보기" onPress={() => reset([{ name: 'calendar' }, { name: 'day', date: today }])} /><Button label="캘린더에서 보기" onPress={() => reset({ name: 'calendar' })} /></>}>
      <TopBar showBack={false} />
      <View style={[st.scanCard, { height: 239, marginBottom: 28 }]}><MiniGrid classes={parsed} colored /></View>
      <Text style={[type.hero, { fontSize: 28 }]}>시간표를 등록했어요</Text>
      <Text style={[type.small, { marginTop: 6, marginBottom: 24 }]}>TODAY와 CALENDAR에 반영했어요.</Text>
      <Divider style={{ opacity: 0.15 }} />
      <View style={{ flexDirection: 'row', paddingVertical: 14 }}><Text style={[type.small, { flex: 1 }]}>학기</Text><Text style={type.small}>{settings.semester} · 16주</Text></View>
      <Divider style={{ opacity: 0.15 }} />
      <View style={{ flexDirection: 'row', paddingVertical: 14 }}><Text style={[type.small, { flex: 1 }]}>등록한 수업</Text><View style={st.countPill}><Text style={{ fontFamily: fonts.bold, color: colors.white, fontSize: 12 }}>{parsed.length}개</Text></View></View>
    </Screen>
  );
}

const st = StyleSheet.create({
  method: { flexDirection: 'row', alignItems: 'center', height: 79, borderRadius: 20, paddingLeft: 31, paddingRight: 21, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  methodIcon: { width: 28, height: 28, marginRight: 26, alignItems: 'center', justifyContent: 'center' },
  recTag: { alignSelf: 'flex-start', backgroundColor: colors.mint, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, marginBottom: -14 },
  paste: { minHeight: 220, borderRadius: 12, backgroundColor: '#EDEDEB', padding: 16, fontFamily: fonts.regular, fontSize: 15, color: colors.black, textAlignVertical: 'top' },
  q: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: colors.gray, alignItems: 'center', justifyContent: 'center' },
  scanCard: { borderRadius: 14, overflow: 'hidden', backgroundColor: colors.white, ...shadow },
  scanLine: { position: 'absolute', left: 0, right: 0, height: 5, backgroundColor: colors.mint, shadowColor: colors.mint, shadowOpacity: 0.6, shadowRadius: 8 },
  input: { borderBottomWidth: 1, borderBottomColor: colors.black, fontFamily: fonts.medium, fontSize: 17, paddingVertical: 6, color: colors.black },
  countPill: { backgroundColor: colors.magenta, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 3 },
});
