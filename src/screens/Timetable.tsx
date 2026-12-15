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
  const shot = () => navigate({ name: 'ttShot' });
  return (
    <Screen scroll footer={<Button label="시간표 등록 건너뛰기" onPress={() => reset({ name: 'calendar' })} />}>
      <TopBar showBack={canGoBack} />
      <Hero label="TIMETABLE" title="시간표 가져오기" />
      <View style={{ gap: 22, marginTop: 40 }}>
        <View style={st.recTag}><Text style={{ fontFamily: fonts.bold, fontSize: 11, color: colors.black }}>추천</Text></View>
        <Item rec icon={<Glyph d="M4 6h16v12H4z M8 10a1.5 1.5 0 1 0 0.01 0 M4 16l5-4 4 3 3-2 4 3" />} title="스크린샷" sub="시간표 캡처 한 장이면 끝" onPress={shot} />
        <Item icon={<Glyph d="M5 7h14 M5 11h14 M5 15h9" />} title="텍스트 붙여넣기" sub="복사한 글자 그대로" onPress={() => navigate({ name: 'ttPaste' })} />
        <Item icon={<Glyph d="M7 4h7l4 4v12H7z M14 4v4h4" />} title="파일" sub="CSV · ICS" onPress={() => showToast({ message: '파일 가져오기는 준비 중이에요' })} />
        <Item icon={<Glyph d="M5 5h6v6H5z M13 5h6v6h-6z M5 13h6v6H5z M16 13v6 M13 16h6" />} title="직접 입력" sub="하나씩 넣기" onPress={() => { setParsed([]); navigate({ name: 'ttEdit' }); }} />
      </View>
    </Screen>
  );
}
const Glyph = ({ d }: { d: string }) => <Svg width={22} height={22} viewBox="0 0 24 24"><Path d={d} stroke={colors.black} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;

// 공통: "← 다른 방법 선택" (피그마 SUIT SemiBold 19, y116)
function BackToMethods({ size = 19, style }: { size?: number; style?: any }) {
  const { reset } = useApp();
  return <Pressable onPress={() => reset({ name: 'ttImport' })} hitSlop={8} style={style}><Text style={{ fontFamily: fonts.semibold, fontSize: size, color: '#111' }}>{size === 19 ? '← ' : ''}다른 방법 선택</Text></Pressable>;
}
const H1 = (t: string, size = 30) => <Text style={{ fontFamily: fonts.titleBold, fontSize: size, lineHeight: size + 11, color: '#111' }}>{t}</Text>;

// ── T-07 텍스트 붙여넣기 (236:2644 / 413:263) ──
export function TimetablePasteScreen() {
  const { navigate, setParsed, demo, back } = useApp();
  const [text, setText] = useState(demo ? SAMPLE_TEXT : '');
  const [err, setErr] = useState('');
  const [help, setHelp] = useState(false);
  const go = () => { const p = parseTimetable(text); if (!p.length) { setErr('수업을 찾지 못했어요. 한 줄에 "과목 요일 시간" 형식으로 넣어 주세요'); return; } setParsed(p); navigate({ name: 'ttScan' }); };
  return (
    <Screen scroll pad={28} footer={<Button label="수업 확인하기" onPress={go} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 27, marginLeft: -4 }}>
        <Pressable onPress={back} hitSlop={10}><Text style={{ fontFamily: fonts.semibold, fontSize: 19, color: '#111' }}>←</Text></Pressable>
        <View style={{ marginLeft: 4, marginTop: 2 }}><BackToMethods size={15} /></View>
      </View>
      <View style={{ marginTop: 31, marginLeft: -4 }}>{H1('시간표를 붙여넣어 주세요')}</View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
        <Text style={{ fontFamily: fonts.light, fontSize: 15, lineHeight: 23, color: '#111' }}>한 줄에 수업 하나씩. 형식은 자유롭게 써도 돼요.</Text>
        <Pressable onPress={() => setHelp(!help)} style={[st.q, help && { backgroundColor: '#111' }]}><Text style={{ fontSize: 13, fontFamily: fonts.bold, color: help ? colors.mint : '#6A6A74' }}>?</Text></Pressable>
      </View>
      <TextInput value={text} onChangeText={t => { setText(t); setErr(''); }} multiline placeholder="텍스트 입력" placeholderTextColor="rgba(17,17,17,0.61)" style={[st.paste, { boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any]} />
      {err ? <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.magenta, marginTop: 8 }}>{err}</Text> : null}
      {help ? <View style={[st.help, { boxShadow: '0px 6px 16px rgba(0,0,0,0.08)' } as any]}>
        <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: '#111', marginBottom: 6 }}>이렇게 써 주세요</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: '#6A6A74' }}>디자인사 월 13:00-15:00 인문관 301{'\n'}영어회화 월수 15:00-16:15{'\n'}과목 · 요일 · 시간 · 강의실(선택)</Text>
      </View> : null}
    </Screen>
  );
}

// ── 스크린샷으로 가져오기 (236:3426) ──
export function TimetableShotScreen() {
  const { navigate, setParsed, demo, showToast } = useApp();
  const pick = () => { if (demo) { setParsed(parseTimetable(SAMPLE_TEXT)); navigate({ name: 'ttScan' }); } else showToast({ message: '스크린샷 인식은 준비 중이에요 · 텍스트 붙여넣기를 써 주세요' }); };
  return (
    <Screen footer={<Button label="저장" onPress={pick} />}>
      <TopBar />
      <BackToMethods style={{ marginTop: 4 }} />
      <View style={{ marginTop: 31 }}>{H1('스크린샷으로 가져오기')}</View>
      <Text style={{ fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, color: '#111', marginTop: 16 }}>에브리타임 등 시간표 화면을 캡처해 올려주세요.</Text>
      <Pressable onPress={pick} style={st.upload} accessibilityLabel="시간표 캡처 올리기">
        <Svg width={56} height={47} viewBox="0 0 56 47"><Rect x={0.75} y={0.75} width={54.5} height={45.5} rx={6} stroke="#fff" strokeWidth={1.5} fill="none" /><Rect x={13} y={11} width={10} height={10} rx={5} fill="#fff" /><Path d="M4 42 L20 27 L30 35 L40 25 L52 37" stroke="#fff" strokeWidth={1.5} fill="none" strokeLinejoin="round" /></Svg>
      </Pressable>
    </Screen>
  );
}

// ── T-06 읽는 중 (264:3501) — 로딩: 스캔 선 반복, 선 아래는 원래 블록 색 ──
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
      <BackToMethods style={{ marginTop: 4 }} />
      <View style={[st.scanCard, { height: H, marginTop: 55, marginHorizontal: 15 }]}>
        <ScanGrid />
        <Animated.View style={[StyleSheet.absoluteFill, { top, bottom: undefined, height: Animated.subtract(H, top) as any, overflow: 'hidden' }]} pointerEvents="none">
          <Animated.View style={{ marginTop: Animated.multiply(top, -1) as any, height: H }}><ScanGrid colored /></Animated.View>
        </Animated.View>
        <Animated.View style={[st.scanLine, { top }]} />
      </View>
      <Text style={{ fontFamily: fonts.titleBold, fontSize: 26, lineHeight: 35, color: '#111', textAlign: 'center', marginTop: 42 }}>시간표를 읽고 있어요</Text>
      <Text style={{ fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, color: '#111', textAlign: 'center', marginTop: 26 }}>강의명 · 요일 · 시간 · 강의실을 찾는 중</Text>
      <View style={{ marginTop: 40, gap: 12 }}>
        {steps.map((s, i) => {
          const done = step > i, cur = step === i;
          return (
            <View key={s} style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 48, height: 25, opacity: 0.46 }}>
              <Text style={{ width: 134, fontFamily: fonts.regular, fontSize: 16, color: '#111' }}>{s}</Text>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: done ? 'rgba(11,212,192,0.95)' : 'transparent' }} />
              <Text style={{ width: 107, textAlign: 'right', fontFamily: fonts.bold, fontSize: 15, color: '#111' }}>{done ? '완료' : cur ? '진행 중' : '대기'}</Text>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

// 스캔·완료 화면 시간표 (피그마 T-06: 월·화·수·금 도미노 블록 위치 그대로)
const SCAN_BLOCKS: { type: DominoType; x: number; y: number; h?: number }[] = [
  { type: 'clover', x: 37, y: 61 }, { type: 'face', x: 87, y: 110 }, { type: 'penguin', x: 138, y: 85, h: 47 }, { type: 'star', x: 239, y: 37 },
];
function ScanGrid({ colored }: { colored?: boolean }) {
  return (
    <View style={{ width: '100%', height: '100%', backgroundColor: '#FBFBFB' }}>
      {['월', '화', '수', '목', '금'].map((d, i) => <Text key={d} style={{ position: 'absolute', left: 34 + i * 51, width: 52, textAlign: 'center', top: 15, fontFamily: fonts.medium, fontSize: 14, color: '#C5C5C5' }}>{d}</Text>)}
      {[9, 10, 11, 12, 13, 14, 15, 16].map((h, i) => (
        <View key={h} style={{ position: 'absolute', left: 0, right: 0, top: 36 + i * 24.5 - 9, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ width: 34, paddingLeft: 10, fontFamily: fonts.regular, fontSize: 14, color: '#8C8CB9' }}>{h}</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: '#E2E2E7', marginRight: 18, marginTop: 9 }} />
        </View>
      ))}
      {SCAN_BLOCKS.map((b, i) => (
        <View key={i} style={{ position: 'absolute', left: b.x, top: b.y, width: 51, height: b.h ?? 97, overflow: 'hidden' }}>
          <DominoArt type={b.type} width={51} id={`sg${i}${colored ? 'c' : 'm'}`} mono={!colored} />
        </View>
      ))}
    </View>
  );
}

// 미니 시간표 — scan(308×239, 도미노 블록) / result(337×294, 색 블록)
const BLOCKS: DominoType[] = ['clover', 'face', 'penguin', 'star', 'spark'];
const RESULT_COLORS = [{ bg: '#0BD4C0', fg: '#111' }, { bg: '#3157FF', fg: '#fff' }, { bg: '#3157FF', fg: '#fff' }, { bg: '#FF2EA6', fg: '#fff' }, { bg: '#C9C9D1', fg: '#000' }, { bg: '#EDEDF0', fg: '#8E8E98' }];
function MiniGrid({ classes, colored, variant = 'scan' }: { classes: ParsedClass[]; colored?: boolean; variant?: 'scan' | 'result' }) {
  const R = variant === 'result';
  const colW = R ? 61.6 : 51, top = R ? 48 : 36, rowH = R ? 30 : 24.5, left = R ? 29 : 34, hours = [9, 10, 11, 12, 13, 14, 15, 16];
  const maxY = top + (hours.length - 0.2) * rowH;
  return (
    <View style={{ width: '100%', height: '100%', backgroundColor: '#FBFBFB' }}>
      {['월', '화', '수', '목', '금'].map((d, i) => <Text key={d} style={{ position: 'absolute', left: left + i * colW, width: colW, textAlign: 'center', top: R ? 22 : 15, fontFamily: fonts.medium, fontSize: 14, color: R ? '#111' : '#C5C5C5' }}>{d}</Text>)}
      {hours.map((h, i) => (
        <View key={h} style={{ position: 'absolute', left: 0, right: 0, top: top + i * rowH - 9, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ width: left, paddingLeft: R ? 0 : 10, textAlign: R ? 'center' : 'left', fontFamily: fonts.regular, fontSize: 14, color: R ? '#9A9AA3' : '#8C8CB9' }}>{h}</Text>
          <View style={{ flex: 1, height: 1, backgroundColor: '#E2E2E7', marginRight: R ? 0 : 18, marginTop: 9 }} />
        </View>
      ))}
      {classes.flatMap((c, ci) => c.days.filter(d => d >= 1 && d <= 5).map(d => {
        const [fh, fm] = c.from.split(':').map(Number); const [th, tm] = c.to.split(':').map(Number);
        const y0 = top + (fh + fm / 60 - 9) * rowH, y1 = Math.min(maxY, top + (th + tm / 60 - 9) * rowH); if (y0 > maxY - 10) return null;
        const col = RESULT_COLORS[ci % RESULT_COLORS.length];
        return (
          <View key={`${ci}-${d}`} style={{ position: 'absolute', left: left + (d - 1) * colW, top: y0, width: colW - (R ? 0 : 1), height: y1 - y0, overflow: 'hidden', backgroundColor: R ? col.bg : undefined, paddingHorizontal: R ? 6 : 0, paddingTop: R ? 5 : 0 }}>
            {R ? <>
              <Text numberOfLines={2} style={{ fontFamily: fonts.bold, fontSize: 10, lineHeight: 12, color: col.fg }}>{c.title}</Text>
              <Text style={{ fontFamily: fonts.medium, fontSize: 8, color: col.fg, opacity: 0.8, marginTop: 2 }}>{c.from}-{c.to}</Text>
            </> : colored ? <DominoArt type={BLOCKS[ci % 5]} width={colW - 1} id={`mg${ci}${d}`} /> : <DominoArt type={BLOCKS[ci % 5]} width={colW - 1} id={`mm${ci}${d}`} mono />}
          </View>
        );
      }))}
    </View>
  );
}

// ── T-04 결과 (236:2815) ──
export function TimetableResultScreen() {
  const { parsed, setParsed, navigate, registerClasses, settings, showToast } = useApp();
  return (
    <Screen scroll footer={<Button label={parsed.length ? `${parsed.length}개 수업 등록하기` : '수업을 추가해 주세요'} disabled={!parsed.length} onPress={() => { registerClasses(parsed); navigate({ name: 'ttDone' }); }} />}>
      <TopBar />
      <BackToMethods style={{ marginTop: 4, marginLeft: 1 }} />
      <View style={[st.semester, { boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any]}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: '#111' }}>학기 기간</Text>
          <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: '#111', marginTop: 2 }}>{settings.semester} · 16주</Text>
        </View>
        <Pressable onPress={() => showToast({ message: '학기 기간 수정은 준비 중이에요' })} style={[st.darkPill, { boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any]}><Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.mint }}>수정</Text></Pressable>
      </View>
      <View style={{ marginTop: 84 }}>{H1(parsed.length ? `수업 ${parsed.length}개를 찾았어요` : '수업을 직접 넣어 주세요')}</View>
      <Button kind="mint" label="+ 수업 추가" onPress={() => navigate({ name: 'ttEdit' })} style={{ marginTop: 35, borderColor: 'rgba(168,255,246,0.1)' }} />
      {parsed.length ? <View style={[st.scanCard, { height: 294, marginTop: 35 }]}><MiniGrid classes={parsed} variant="result" /></View> : null}
      <View style={{ marginTop: 49 }}>
        {parsed.map((c, i) => (
          <View key={i}>
            {i ? <View style={{ height: 1, backgroundColor: 'rgba(17,17,17,0.1)' }} /> : null}
            <Pressable onPress={() => navigate({ name: 'ttEdit', idx: i })} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, color: '#111' }}>{c.title}</Text>
                <Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: '#111', marginTop: 2 }}>{c.days.map(d => WD[d]).join(' ')} {c.from}–{c.to}{c.place ? ` · ${c.place}` : ''}</Text>
              </View>
              <Pressable onPress={() => setParsed(parsed.filter((_, k) => k !== i))} style={st.delPill}><Text style={{ fontFamily: fonts.medium, fontSize: 14, color: '#111' }}>삭제</Text></Pressable>
            </Pressable>
          </View>
        ))}
      </View>
    </Screen>
  );
}

// ── 수업 수정 / 추가 (236:2939) ──
export function TimetableEditScreen({ idx }: { idx?: number }) {
  const { parsed, setParsed, back } = useApp();
  const cur = idx != null ? parsed[idx] : undefined;
  const [f, setF] = useState({ title: cur?.title ?? '', days: cur?.days ?? [1], from: cur?.from ?? '09:00', to: cur?.to ?? '10:30', place: cur?.place ?? '', skipPlace: false });
  const save = () => {
    if (!f.title.trim() || !f.days.length) return;
    const c = { title: f.title.trim(), days: f.days, from: f.from, to: f.to, place: f.skipPlace ? undefined : f.place || undefined };
    setParsed(idx != null ? parsed.map((x, k) => (k === idx ? c : x)) : [...parsed, c]); back();
  };
  const Label = ({ t }: { t: string }) => <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: '#111' }}>{t}</Text>;
  return (
    <Screen scroll footer={<Button label="저장" onPress={save} />}>
      <TopBar />
      <BackToMethods style={{ marginTop: 4 }} />
      <View style={{ marginTop: 31 }}>{H1(idx != null ? '수업 수정' : '수업 추가')}</View>
      <Text style={{ fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, color: '#111', marginTop: 16 }}>한 줄에 수업 하나씩. 형식은 자유롭게 써도 돼요.</Text>
      <View style={{ marginTop: 27 }}><Label t="강의명" /><TextInput value={f.title} onChangeText={t => setF({ ...f, title: t })} placeholder="예: 영어회화" placeholderTextColor="rgba(17,17,17,0.35)" style={st.field} /></View>
      <View style={{ marginTop: 31 }}><Label t="요일" />
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>{DAYS.map(d => { const k = dayIdx(d); const on = f.days.includes(k); return (
          <Pressable key={d} onPress={() => setF({ ...f, days: on ? f.days.filter(x => x !== k) : [...f.days, k] })} style={[st.dayChip, on ? ({ backgroundColor: '#111', borderColor: 'rgba(168,255,246,0.1)', boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 6px 16px rgba(0,0,0,0.08)' } as any) : ({ boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 6px 16px rgba(0,0,0,0.08)' } as any)]}>
            <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: on ? colors.mint : '#000' }}>{d}</Text>
          </Pressable>); })}</View>
      </View>
      <View style={{ marginTop: 36 }}><Label t="시간" />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextInput value={f.from} onChangeText={t => setF({ ...f, from: t })} style={[st.field, { flex: 0, width: 70, fontFamily: fonts.semibold }]} />
          <Text style={{ fontFamily: fonts.semibold, fontSize: 19, color: '#111', marginHorizontal: 8, marginTop: 8 }}>–</Text>
          <TextInput value={f.to} onChangeText={t => setF({ ...f, to: t })} style={[st.field, { flex: 1, fontFamily: fonts.semibold }]} />
        </View>
      </View>
      <View style={{ marginTop: 36 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Label t="강의실" />
          {cur?.place ? <><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#D9D9D9', marginLeft: 8, marginRight: 8 }} /><Text style={{ fontFamily: fonts.regular, fontSize: 14, color: 'rgba(17,17,17,0.54)' }}>인식 결과 '{cur.place}' 확인</Text></> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextInput value={f.place} onChangeText={t => setF({ ...f, place: t })} placeholder="예: 인문관 105" placeholderTextColor="rgba(17,17,17,0.35)" editable={!f.skipPlace} style={[st.field, { flex: 1, borderBottomWidth: 0, opacity: f.skipPlace ? 0.4 : 1 }]} />
          <Pressable onPress={() => setF({ ...f, skipPlace: !f.skipPlace })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 43, height: 26, borderRadius: 13, backgroundColor: f.skipPlace ? colors.mint : 'rgba(17,17,17,0.12)', justifyContent: 'center' }}><View style={{ position: 'absolute', left: f.skipPlace ? 20 : 3, width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' }} /></View>
            <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: 'rgba(17,17,17,0.71)' }}>생략하기</Text>
          </Pressable>
        </View>
        <View style={{ height: 0.5, backgroundColor: 'rgba(17,17,17,0.5)', marginTop: 8 }} />
      </View>
      <View style={{ marginTop: 29 }}><Label t="반복" /><Text style={[st.field, { borderBottomWidth: 1 }]}>매주 · 학기 전체</Text></View>
    </Screen>
  );
}

// ── 시간표 등록 완료 (236:3146) ──
export function TimetableDoneScreen() {
  const { reset, parsed, settings, events } = useApp();
  const sem = settings.semester.match(/(\d{4})\.(\d{2})\.(\d{2})\s*[–-]\s*(\d{2})\.(\d{2})/);
  const overlap = events.filter(e => e.kind !== 'class' && e.start && parsed.some(c => c.days.includes(new Date(e.start!.slice(0, 10)).getDay()) && e.start!.slice(11, 16) < c.to && (e.end ?? e.start!).slice(11, 16) > c.from)).length;
  return (
    <Screen footer={<><Button kind="mint" label="오늘 일정 보기" onPress={() => reset({ name: 'today' })} /><Button label="캘린더에서 보기" onPress={() => reset({ name: 'calendar' })} /></>}>
      <TopBar />
      <BackToMethods style={{ marginTop: 4 }} />
      <View style={[st.scanCard, { height: 239, marginTop: 27, marginHorizontal: 15 }]}><ScanGrid colored /></View>
      <View style={{ marginTop: 32 }}>{H1('시간표를 등록했어요')}</View>
      <Text style={{ fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, color: '#111', marginTop: 10 }}>TODAY와 CALENDAR에 반영했어요.</Text>
      <View style={{ height: 1, backgroundColor: 'rgba(17,17,17,0.1)', marginTop: 27 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 50 }}><Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 14, color: '#111' }}>학기</Text><Text style={{ fontFamily: fonts.regular, fontSize: 14, color: '#111' }}>{sem ? `${sem[2]}.${sem[3]} - ${sem[4]}.${sem[5]}` : settings.semester}</Text></View>
      <View style={{ height: 1, backgroundColor: 'rgba(17,17,17,0.1)' }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 56 }}><Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 14, color: '#111' }}>기존 일정과 겹침</Text><View style={st.countPill}><Text style={{ fontFamily: fonts.bold, color: '#fff', fontSize: 12 }}>{overlap}건</Text></View></View>
    </Screen>
  );
}

const st = StyleSheet.create({
  method: { flexDirection: 'row', alignItems: 'center', height: 79, borderRadius: 20, paddingLeft: 31, paddingRight: 21, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  methodIcon: { width: 28, height: 28, marginRight: 26, alignItems: 'center', justifyContent: 'center' },
  recTag: { alignSelf: 'flex-start', backgroundColor: colors.mint, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, marginBottom: -14 },
  paste: { marginTop: 37, minHeight: 63, borderRadius: 20, backgroundColor: '#DADADA', paddingHorizontal: 19, paddingTop: 19, paddingBottom: 19, fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, color: '#111', textAlignVertical: 'top', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' } as any,
  help: { position: 'absolute', left: 24, top: 132, width: 280, borderRadius: 15, backgroundColor: '#FBFBFB', padding: 18, borderWidth: 0.8, borderColor: 'rgba(17,17,17,0.07)' },
  upload: { marginTop: 55, height: 195, borderRadius: 28, backgroundColor: 'rgba(11,212,192,0.22)', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', alignItems: 'center', justifyContent: 'center' },
  semester: { marginTop: 31, height: 103, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', flexDirection: 'row', alignItems: 'center', paddingLeft: 19, paddingRight: 14 },
  darkPill: { width: 56, height: 33, borderRadius: 100, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)' },
  delPill: { width: 87, height: 38, borderRadius: 17.9, backgroundColor: '#E3E3E3', alignItems: 'center', justifyContent: 'center', borderWidth: 0.9, borderColor: 'rgba(17,17,17,0.07)' },
  field: { fontFamily: fonts.bold, fontSize: 19, lineHeight: 27, color: '#111', paddingTop: 8, paddingBottom: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(17,17,17,0.85)' },
  dayChip: { width: 45, height: 39, borderRadius: 14.5, backgroundColor: '#FBFBFB', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  q: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#ECECF0', alignItems: 'center', justifyContent: 'center', marginLeft: 'auto' },
  scanCard: { borderRadius: 14.5, overflow: 'hidden', backgroundColor: '#FBFBFB', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', marginHorizontal: 0 },
  scanLine: { position: 'absolute', left: 0, right: 0, height: 5, backgroundColor: colors.mint, shadowColor: colors.mint, shadowOpacity: 0.6, shadowRadius: 8 },
  input: { borderBottomWidth: 1, borderBottomColor: colors.black, fontFamily: fonts.medium, fontSize: 17, paddingVertical: 6, color: colors.black },
  countPill: { backgroundColor: colors.magenta, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
});
