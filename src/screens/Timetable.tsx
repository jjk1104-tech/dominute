// B 시간표 가져오기: 방법 고르기 → 텍스트 붙여넣기/직접 입력 → 읽는 중(스캔) → 결과 → 등록 완료
import React, { useEffect, useRef, useState } from 'react';
import { gz } from '../lib/screen';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { Button, Card, Divider, Hero, Pill, Screen, Sheet, TextLink, TopBar, FieldLabel } from '../components/ui';
import { Chevron } from '../components/icons';
import { DominoArt, DominoType } from '../components/Domino';
import { KeyDomino } from './Chain';
import { WheelCol } from '../components/Wheel';
import { useTopInset } from '../components/ui';
import { colors, fonts, shadow, type } from '../theme';
import { ParsedClass, useApp } from '../state/AppState';
import { WD } from '../lib/time';
import { toHours } from '../lib/chain';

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
  const [text, setText] = useState('');
  const [help, setHelp] = useState(false);
  const [focus, setFocus] = useState(false);
  const go = () => { const p = parseTimetable(text.trim() ? text : demo ? SAMPLE_TEXT : ''); if (!p.length) { navigate({ name: 'ttError' }); return; } setParsed(p); navigate({ name: 'ttScan' }); };
  const filled = text.length > 0 || focus;
  const lines = Math.max(1, text.split('\n').length);
  const BOX = '0px 6px 16px rgba(5,26,23,0.08), 0px 1px 2px rgba(0,0,0,0.04), inset 0px 1px 0px #FFFFFF';
  return (
    <Screen scroll pad={28} footer={<Button label="수업 확인하기" onPress={go} />}>
      {/* T-07 (236:2644 · 236:2718 · 413:263 · 413:297) */}
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 27, marginLeft: -4 }}>
        <Pressable onPress={back} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 19, letterSpacing: -0.19, color: '#111' }}>←</Text>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, letterSpacing: -0.15, color: '#111', marginLeft: 4, marginTop: 2 }}>다른 방법 선택</Text>
        </Pressable>
      </View>
      <Text style={{ marginTop: 31, marginLeft: -4, fontFamily: fonts.titleBold, fontSize: 30, lineHeight: 41, letterSpacing: -0.9, color: '#111' }}>시간표를 붙여넣어 주세요</Text>
      <View style={{ marginTop: 3, height: 23, justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.light, fontSize: 15, lineHeight: 23, letterSpacing: -0.15, color: '#111' }}>한 줄에 수업 하나씩. 형식은 자유롭게 써도 돼요.</Text>
        <Pressable onPress={() => setHelp(!help)} hitSlop={10} accessibilityLabel="도움말" style={{ position: 'absolute', left: 284, top: 0, width: 22, height: 22, borderRadius: 11, backgroundColor: help ? '#111' : '#ECECF0', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 13, fontFamily: fonts.bold, color: help ? colors.mint : '#6A6A74' }}>?</Text>
        </Pressable>
      </View>
      <TextInput value={text} onChangeText={setText} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} multiline scrollEnabled={false}
        placeholder="텍스트 입력" placeholderTextColor="rgba(17,17,17,0.61)"
        style={[{ marginTop: 37, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', color: '#111', textAlignVertical: 'top', outlineStyle: 'none', boxShadow: BOX } as any,
          filled ? { backgroundColor: '#FBFBFB', paddingHorizontal: 22, paddingTop: 22, paddingBottom: 22, fontFamily: fonts.regular, fontSize: 15, lineHeight: 29, height: Math.max(63, 44 + lines * 29) }
            : { backgroundColor: '#DADADA', paddingHorizontal: 18, paddingTop: 18, paddingBottom: 18, fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, letterSpacing: -0.16, height: 63 }]} />
      {help ? <View style={{ position: 'absolute', left: 24, top: 132, width: 280, height: 124, borderRadius: 15, backgroundColor: '#FBFBFB', borderWidth: 0.83, borderColor: 'rgba(17,17,17,0.07)', paddingLeft: 20, paddingTop: 17, boxShadow: 'inset 0px 0.83px 3.3px #FFFFFF, 0px 1.66px 5px rgba(0,0,0,0.16)', zIndex: 5 } as any}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 11.1, lineHeight: 16, letterSpacing: -0.11, color: '#111' }}>사진에서 글자 복사하는 법</Text>
        {['사진 앱에서 시간표 이미지를 열어요', '글자를 길게 눌러 전체 선택 후 복사해요', '여기에 붙여넣으면 수업을 나눠 드려요'].map((t, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginTop: i === 0 ? 12 : 7, height: 16 }}>
            <View style={{ width: 13, height: 13, borderRadius: 6.5, borderWidth: 0.6, borderColor: '#111', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.medium, fontSize: 8.3, lineHeight: 12, color: '#111' }}>{i + 1}</Text></View>
            <Text style={{ marginLeft: 9, fontFamily: fonts.regular, fontSize: 10, lineHeight: 15, color: '#111' }}>{t}</Text>
          </View>
        ))}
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
          <View style={{ width: 51, height: 96 }}><DominoArt type={b.type} width={51} id={`sg${i}${colored ? 'c' : 'm'}`} mono={!colored} /></View>
        </View>
      ))}
    </View>
  );
}

// 미니 시간표 — scan(308×239, 도미노 블록) / result(337×294, 색 블록)
const BLOCKS: DominoType[] = ['clover', 'face', 'penguin', 'star', 'spark'];
const RESULT_COLORS = [{ bg: '#0BD4C0', fg: '#111' }, { bg: '#3157FF', fg: '#fff' }, { bg: '#3157FF', fg: '#fff' }, { bg: '#FF2EA6', fg: '#fff' }, { bg: '#C9C9D1', fg: '#000' }, { bg: '#EDEDF0', fg: '#8E8E98' }];
type BRect = { x: number; y: number; w: number; h: number };
function MiniGrid({ classes, colored, variant = 'scan', onLong, overlay }: { classes: ParsedClass[]; colored?: boolean; variant?: 'scan' | 'result'; onLong?: (i: number, d: number) => void; overlay?: (rect: (ci: number, d: number) => BRect) => React.ReactNode }) {
  const R = variant === 'result';
  // result(236:2815): 시 줄 y=48+30n, 블록 y=49+30(시-9), 열 x=29+61.5n, 금요일 블록은 56폭(카드 안쪽 6px 여백)
  const colW = R ? 61.5 : 51, top = R ? 49 : 36, rowH = R ? 30 : 24.5, left = R ? 29 : 34, hours = [9, 10, 11, 12, 13, 14, 15, 16];
  const bw = (d: number) => (R ? (d === 5 ? 56 : 62) : colW - 1);
  const maxY = top + (hours.length - 0.2) * rowH;
  const rect = (ci: number, d: number): BRect => { const c = classes[ci]; const [fh, fm] = c.from.split(':').map(Number); const [th, tm] = c.to.split(':').map(Number); const y = top + (fh + fm / 60 - 9) * rowH; return { x: left + (d - 1) * colW, y, w: bw(d), h: Math.min(maxY, top + (th + tm / 60 - 9) * rowH) - y }; };
  return (
    <View style={{ width: '100%', height: '100%', backgroundColor: R ? 'transparent' : '#FBFBFB' }}>
      {['월', '화', '수', '목', '금'].map((d, i) => <Text key={d} style={{ position: 'absolute', left: left + i * colW, width: R ? 63 : colW, textAlign: 'center', top: R ? 22 : 15, fontFamily: fonts.medium, fontSize: 14, color: R ? '#111' : '#C5C5C5' }}>{d}</Text>)}
      {R ? hours.map((h, i) => (
        <React.Fragment key={h}>
          <View style={{ position: 'absolute', left: 29, width: 308, top: 48 + i * 30, height: 1, backgroundColor: '#E2E2E7' }} />
          <Text style={{ position: 'absolute', left: 0, width: 20, top: 47 + i * 30, textAlign: 'center', fontFamily: fonts.regular, fontSize: 14, lineHeight: 17, color: '#9A9AA3' }}>{h}</Text>
        </React.Fragment>
      )) : hours.map((h, i) => (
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
          <Pressable key={`${ci}-${d}`} disabled={!onLong} delayLongPress={350} onLongPress={() => onLong?.(ci, d)} style={{ position: 'absolute', left: left + (d - 1) * colW, top: y0, width: bw(d), height: y1 - y0, overflow: 'hidden', backgroundColor: R ? col.bg : undefined, paddingHorizontal: R ? 6 : 0, paddingTop: R ? 5 : 0 }}>
            {R ? <>
              <Text numberOfLines={2} style={{ fontFamily: fonts.bold, fontSize: 10, lineHeight: 12, color: col.fg }}>{c.title}</Text>
              <Text style={{ fontFamily: fonts.medium, fontSize: 8, color: col.fg, opacity: 0.8, marginTop: 2 }}>{c.from}-{c.to}</Text>
            </> : colored ? <DominoArt type={BLOCKS[ci % 5]} width={colW - 1} id={`mg${ci}${d}`} /> : <DominoArt type={BLOCKS[ci % 5]} width={colW - 1} id={`mm${ci}${d}`} mono />}
          </Pressable>
        );
      }))}
      {overlay ? overlay(rect) : null}
    </View>
  );
}

// ── T-04 결과 (236:2815) + 밀어서 삭제(T-04b) · 꾹 누르기 메뉴(T-04c) · 삭제 확인(T-04d) · 꾹 누르기 안내(T-04e) ──
let ttHintShown = false;
// 시트 공통 글자 · 완료 버튼 (T-06a)
const SH_T = { fontFamily: fonts.bold, fontSize: 22, lineHeight: 27, color: '#111' } as const;
const SH_S = { fontFamily: fonts.regular, fontSize: 14, lineHeight: 17, color: '#8E8E98', marginTop: 6 } as const;
function SheetDone({ onPress }: { onPress: () => void }) {
  return <Pressable onPress={onPress} style={{ marginTop: 16, height: 55, borderRadius: 27.5, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)', boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any}><Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: '#fff' }}>완료</Text></Pressable>;
}
const DIM = 'rgba(0,0,0,0.4)';
// T-04b (251:269): 밀면 줄 배경이 연회색(#F6F6F8)으로, 글자는 8px 왼쪽으로, 오른쪽에서 분홍 '삭제'(76px)가 들어와요
function SwipeRow({ children, onDelete }: { children: React.ReactNode; onDelete: () => void }) {
  const p = useRef(new Animated.Value(0)).current; const open = useRef(false);
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderMove: (_, g) => p.setValue(Math.max(0, Math.min(1, (open.current ? 1 : 0) - gz(g.dx) / 76))),
    onPanResponderRelease: (_, g) => { const v = (open.current ? 1 : 0) - gz(g.dx) / 76; const to = v > 0.5 ? 1 : 0; open.current = to === 1; Animated.spring(p, { toValue: to, useNativeDriver: false, friction: 8 }).start(); },
  })).current;
  return (
    <Animated.View {...pan.panHandlers} style={{ overflow: 'hidden', marginHorizontal: -8, paddingHorizontal: 8, backgroundColor: p.interpolate({ inputRange: [0, 1], outputRange: ['rgba(246,246,248,0)', 'rgba(246,246,248,1)'] }) }}>
      <Animated.View style={{ transform: [{ translateX: p.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }] }}>{children}</Animated.View>
      <Animated.View style={{ position: 'absolute', right: 8, top: 0, bottom: 0, width: 76, opacity: p.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 1, 1] }), transform: [{ translateX: p.interpolate({ inputRange: [0, 1], outputRange: [76, 0] }) }] }}>
        <Pressable onPress={onDelete} style={{ flex: 1, backgroundColor: colors.magenta, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: '#fff' }}>삭제</Text></Pressable>
      </Animated.View>
    </Animated.View>
  );
}
export function TimetableResultScreen() {
  const { parsed, setParsed, navigate, registerClasses, settings, showToast, reset } = useApp();
  const [more, setMore] = useState(false);
  const [menu, setMenu] = useState<{ i: number; d: number } | null>(null);
  const [confirm, setConfirm] = useState<number | null>(null);
  const [hint, setHint] = useState(!ttHintShown && parsed.length > 0);
  const shown = more ? parsed : parsed.slice(0, 3);
  const del = (i: number) => { setParsed(parsed.filter((_, k) => k !== i)); setConfirm(null); };
  const c0 = confirm != null ? parsed[confirm] : undefined;
  return (
    <View style={{ flex: 1 }}>
      <Screen scroll footer={<Button label={parsed.length ? `${parsed.length}개 수업 등록하기` : '수업을 추가해 주세요'} disabled={!parsed.length} onPress={() => { registerClasses(parsed); navigate({ name: 'ttDone' }); }} />}>
        <TopBar />
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
          <BackToMethods style={{ flex: 1, marginLeft: 1 }} />
          <Pressable onPress={() => reset({ name: 'ttImport' })} style={[st.again, { boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any]}><Text style={{ fontFamily: fonts.medium, fontSize: 14, color: '#111' }}>↻ 다시 가져오기</Text></Pressable>
        </View>
        <View style={[st.semester, { boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: '#111' }}>학기 기간</Text>
            <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: '#111', marginTop: 2 }}>{settings.semester} · 16주</Text>
          </View>
          <Pressable onPress={() => showToast({ message: '학기 기간 수정은 준비 중이에요' })} style={[st.darkPill, { boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any]}><Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.mint }}>수정</Text></Pressable>
        </View>
        <View style={{ height: 1, backgroundColor: 'rgba(17,17,17,0.1)', marginTop: 24 }} />
        <View style={{ marginTop: 50 }}>{H1(parsed.length ? `수업 ${parsed.length}개를 찾았어요` : '수업을 직접 넣어 주세요')}</View>
        <Button kind="mint" label="+ 수업 추가" onPress={() => navigate({ name: 'ttEdit' })} style={{ marginTop: 35, borderColor: 'rgba(168,255,246,0.1)' }} />
        {/* 꾹 누르기 메뉴가 뜨면 화면 전체가 흐려지고, 누른 수업만 떠올라요 (T-04c 253:269) */}
        {menu ? <Pressable onPress={() => setMenu(null)} style={{ position: 'absolute', left: -60, right: -60, top: -1500, bottom: -1500, zIndex: 30, backgroundColor: DIM, backdropFilter: 'blur(4px)' } as any} /> : null}
        {parsed.length ? <View style={[st.scanCard, { height: 294, marginTop: 35, boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any, (menu || hint) && { overflow: 'visible', zIndex: 31 }, menu && ({ boxShadow: 'none', borderColor: 'transparent' } as any)]}>
          <MiniGrid classes={parsed} variant="result" onLong={(i, d) => { setHint(false); ttHintShown = true; setMenu({ i, d }); }} overlay={rect => {
            if (menu) {
              const r = rect(menu.i, menu.d); const c = parsed[menu.i]; const col = RESULT_COLORS[menu.i % RESULT_COLORS.length];
              const mx = r.x + 70 + 150 > 337 ? r.x - 6 - 150 - 7 : r.x + 70;
              return <>
                <Pressable onPress={() => setMenu(null)} style={{ position: 'absolute', left: -2, right: -2, top: -2, bottom: -2, borderRadius: 16, backgroundColor: DIM, backdropFilter: 'blur(4px)' } as any} />
                <View style={{ position: 'absolute', left: r.x - 6, top: r.y - 3, width: r.w + 7, height: r.h + 6, borderRadius: 6, backgroundColor: col.bg, paddingHorizontal: 6, paddingTop: 5, boxShadow: '0px 10px 30px rgba(0,0,0,0.18), inset 0px 1px 4px #FFFFFF' } as any}>
                  <Text numberOfLines={2} style={{ fontFamily: fonts.bold, fontSize: 10, lineHeight: 12, color: col.fg }}>{c.title}</Text>
                  <Text style={{ fontFamily: fonts.medium, fontSize: 8, color: col.fg, opacity: 0.8, marginTop: 2 }}>{c.from}-{c.to}</Text>
                </View>
                <View style={{ position: 'absolute', left: mx, top: r.y, width: 150, borderRadius: 14, backgroundColor: '#fff', overflow: 'hidden', boxShadow: '0px 10px 30px rgba(0,0,0,0.18)' } as any}>
                  <Pressable onPress={() => { const i = menu.i; setMenu(null); navigate({ name: 'ttEdit', idx: i }); }} style={{ height: 46, justifyContent: 'center', paddingLeft: 16 }}><Text style={{ fontFamily: fonts.medium, fontSize: 15, color: '#111' }}>수정</Text></Pressable>
                  <View style={{ height: 1, backgroundColor: 'rgba(17,17,17,0.08)' }} />
                  <Pressable onPress={() => { const i = menu.i; setMenu(null); setConfirm(i); }} style={{ height: 45, justifyContent: 'center', paddingLeft: 16 }}><Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.magenta }}>삭제</Text></Pressable>
                </View>
              </>;
            }
            if (hint) {
              const d0 = parsed[0].days.find(d => d >= 1 && d <= 5) ?? 1; const r = rect(0, d0);
              const tx = Math.min(Math.max(r.x - 3, 8), 337 - 230 - 8);
              return <>
                <View pointerEvents="none" style={{ position: 'absolute', left: r.x - 1, top: r.y - 1, width: r.w + 2, height: r.h + 2, borderRadius: 6, borderWidth: 1.5, borderColor: '#111' }} />
                <View pointerEvents="none" style={{ position: 'absolute', left: r.x + r.w / 2 - 7, top: r.y + r.h + 7, width: 14, height: 14, backgroundColor: '#111', transform: [{ rotate: '45deg' }] }} />
                <View style={{ position: 'absolute', left: tx, top: r.y + r.h + 14, width: 230, height: 93, borderRadius: 14, backgroundColor: '#111', paddingLeft: 16, paddingRight: 16, paddingTop: 14, boxShadow: '0px 10px 30px rgba(0,0,0,0.18)' } as any}>
                  <Text style={{ fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: '#fff' }}>수업을 꾹 누르면{'\n'}수정하거나 삭제할 수 있어요</Text>
                  <Pressable onPress={() => { setHint(false); ttHintShown = true; }} hitSlop={10} style={{ position: 'absolute', right: 16, bottom: 16 }}><Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.mint }}>확인</Text></Pressable>
                </View>
              </>;
            }
            return null;
          }} />
        </View> : null}
        <View style={{ marginTop: 49 }}>
          {shown.map((c, i) => (
            <View key={i}>
              {i ? <View style={{ height: 1, backgroundColor: 'rgba(17,17,17,0.1)' }} /> : null}
              <SwipeRow onDelete={() => setConfirm(i)}>
                <Pressable onPress={() => navigate({ name: 'ttEdit', idx: i })} onLongPress={() => setConfirm(i)} style={{ flexDirection: 'row', alignItems: 'center', height: 62 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, color: '#111' }}>{c.title}</Text>
                    <Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: '#111', marginTop: 2 }}>{c.days.map(d => WD[d]).join(' ')} {c.from}–{c.to}{c.place ? ` · ${c.place}` : ''}</Text>
                  </View>
                  {!c.place ? <Pressable onPress={() => navigate({ name: 'ttEdit', idx: i })} style={[st.delPill, { boxShadow: '0px 5.4px 14.4px rgba(5,26,23,0.08), 0px 0.9px 1.8px rgba(0,0,0,0.04), inset 0px 0.9px 0px #FFFFFF' } as any]}><Text style={{ fontFamily: fonts.regular, fontSize: 12.6, color: '#111' }}>확인 필요</Text></Pressable> : null}
                </Pressable>
              </SwipeRow>
            </View>
          ))}
          {parsed.length > 3 && !more ? <Pressable onPress={() => setMore(true)} style={[st.morePill, { boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 2px 6px rgba(0,0,0,0.16)' } as any]}><Text style={{ fontFamily: fonts.regular, fontSize: 14, color: '#111' }}>외 {parsed.length - 3}개 더 보기</Text></Pressable> : null}
        </View>
        {parsed.length ? <View style={{ height: 0.5, backgroundColor: 'rgba(17,17,17,0.5)', marginTop: 28 }} /> : null}
      </Screen>
      {menu ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 91, backgroundColor: DIM, backdropFilter: 'blur(4px)' } as any} /> : null}
      {/* 삭제 확인 (confirmSheet 236:3132) */}
      <Sheet visible={confirm != null} onClose={() => setConfirm(null)}>
        <Text style={{ fontFamily: fonts.titleRegular, fontSize: 26, lineHeight: 34, color: '#111', marginTop: 6 }}>이 일정을 삭제할까요?</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: '#6A6A74', marginTop: 12, marginBottom: 24 }}>{c0 ? `매주 ${c0.days.map(d => WD[d]).join('·')} ${c0.title}(${c0.from}–${c0.to})가\n시간표와 달력에서 모두 지워져요.` : ''}</Text>
        <Pressable onPress={() => confirm != null && del(confirm)} style={[st.delBtn, { boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 6px 16px rgba(0,0,0,0.08)' } as any]}><Text style={{ fontFamily: fonts.title, fontSize: 15, color: colors.mint }}>삭제</Text></Pressable>
        <Button kind="secondary" label="취소" onPress={() => setConfirm(null)} style={{ marginTop: 12 }} />
      </Sheet>
    </View>
  );
}

// ── 수업 수정 / 추가 (236:2939) ──
export function TimetableEditScreen({ idx, eventId }: { idx?: number; eventId?: string }) {
  const { parsed, setParsed, back, events, updateClassSeries } = useApp();
  // 달력에서 연 수업이면, 같은 이름의 수업 일정 묶음에서 요일·시간·강의실을 읽어요
  const ev = eventId ? events.find(e => e.id === eventId) : undefined;
  const fromEvent: ParsedClass | undefined = ev && ev.start && ev.end ? { title: ev.title, from: ev.start.slice(11, 16), to: ev.end.slice(11, 16), place: ev.place,
    days: [...new Set(events.filter(e => e.kind === 'class' && e.title === ev.title && e.start).map(e => new Date(toHours(e.start!.slice(0, 10) + 'T00:00') * 3_600_000).getUTCDay()))].sort() } : undefined;
  const cur = fromEvent ?? (idx != null ? parsed[idx] : undefined);
  const [f, setF] = useState({ title: cur?.title ?? '', days: cur?.days ?? [1], from: cur?.from ?? '09:00', to: cur?.to ?? '10:30', place: cur?.place ?? '', skipPlace: false, repeat: (cur?.repeat ?? 'weekly') as 'weekly' | 'biweekly' | 'weeks', weeks: cur?.weeks ?? Array.from({ length: 16 }, (_, k) => k + 1) });
  const [sheet, setSheet] = useState<null | 'repeat' | 'time'>(null);
  const save = () => {
    if (!f.title.trim() || !f.days.length) return;
    const c = { title: f.title.trim(), days: f.days, from: f.from, to: f.to, place: f.skipPlace ? undefined : f.place || undefined, repeat: f.repeat, weeks: f.repeat === 'weeks' ? f.weeks : undefined };
    if (ev) { updateClassSeries(ev.title, c); back(); return; }
    setParsed(idx != null ? parsed.map((x, k) => (k === idx ? c : x)) : [...parsed, c]); back();
  };
  const Label = ({ t }: { t: string }) => <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: '#111' }}>{t}</Text>;
  return (
    <Screen scroll footer={<Button label="저장" onPress={save} />}>
      <TopBar />
      {idx != null || ev ? null : <BackToMethods style={{ marginTop: 4 }} />}
      <View style={{ marginTop: idx != null || ev ? 6 : 31 }}>{H1(idx != null || ev ? '수업 수정' : '수업 추가')}</View>
      <Text style={{ fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, color: '#111', marginTop: 16 }}>한 줄에 수업 하나씩. 형식은 자유롭게 써도 돼요.</Text>
      <View style={{ marginTop: 27 }}><Label t="강의명" /><TextInput value={f.title} onChangeText={t => setF({ ...f, title: t })} placeholder="예: 영어회화" placeholderTextColor="rgba(17,17,17,0.35)" style={st.field} /></View>
      <View style={{ marginTop: 31 }}><Label t="요일" />
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>{DAYS.map(d => { const k = dayIdx(d); const on = f.days.includes(k); return (
          <Pressable key={d} onPress={() => setF({ ...f, days: on ? f.days.filter(x => x !== k) : [...f.days, k] })} style={[st.dayChip, on ? ({ backgroundColor: '#111', borderColor: 'rgba(168,255,246,0.1)', boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 6px 16px rgba(0,0,0,0.08)' } as any) : ({ boxShadow: 'inset 0px 1px 4px #FFFFFF, 0px 6px 16px rgba(0,0,0,0.08)' } as any)]}>
            <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: on ? colors.mint : '#000' }}>{d}</Text>
          </Pressable>); })}</View>
      </View>
      <Pressable onPress={() => setSheet('time')} style={{ marginTop: 36 }}><Label t="시간" /><Text style={[st.field, { fontFamily: fonts.semibold }]}>{f.from} – {f.to}</Text></Pressable>
      <View style={{ marginTop: 36 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Label t="강의실" />
          {cur?.place ? <><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#D9D9D9', marginLeft: 8, marginRight: 8 }} /><Text style={{ fontFamily: fonts.regular, fontSize: 14, color: 'rgba(17,17,17,0.54)' }}>인식 결과 '{cur.place}' 확인</Text></> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextInput value={f.place} onChangeText={t => setF({ ...f, place: t })} placeholder="예: 인문관 105" placeholderTextColor="rgba(17,17,17,0.35)" editable={!f.skipPlace} style={[st.field, { flex: 1, minWidth: 0, width: 0, borderBottomWidth: 0, opacity: f.skipPlace ? 0.4 : 1 }]} />
          <Pressable onPress={() => setF({ ...f, skipPlace: !f.skipPlace })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 43, height: 26, borderRadius: 13, backgroundColor: f.skipPlace ? colors.mint : 'rgba(17,17,17,0.12)', justifyContent: 'center' }}><View style={{ position: 'absolute', left: f.skipPlace ? 20 : 3, width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' }} /></View>
            <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: 'rgba(17,17,17,0.71)' }}>생략하기</Text>
          </Pressable>
        </View>
        <View style={{ height: 0.5, backgroundColor: 'rgba(17,17,17,0.5)', marginTop: 8 }} />
      </View>
      <Pressable onPress={() => setSheet('repeat')} style={{ marginTop: 29 }}><Label t="반복" /><Text style={[st.field, { borderBottomWidth: 1 }]}>{f.repeat === 'weekly' ? '매주 · 학기 전체' : f.repeat === 'biweekly' ? '격주 · 학기 전체' : `특정 주만 · ${f.weeks.length}주`}</Text></Pressable>
      {/* 반복 (T-06a / T-06b) */}
      <Sheet visible={sheet === 'repeat'} onClose={() => setSheet(null)}>
        {/* T-06a (249:269) */}
        <Text style={SH_T}>반복</Text>
        <Text style={SH_S}>이 수업이 언제 열리는지 골라주세요</Text>
        <View style={{ height: 16 }} />
        {([['weekly', '매주', '학기 내내 매주 같은 시간'], ['biweekly', '격주', '2주에 한 번 · 시작 주를 골라요'], ['weeks', '특정 주만', '원하는 주만 골라요 (예: 1~8주)']] as const).map(([k, l, d]) => {
          const on = f.repeat === k;
          return (
            <Pressable key={k} onPress={() => setF({ ...f, repeat: k })} style={{ flexDirection: 'row', alignItems: 'center', height: 68 }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 1 : 1.5, borderColor: on ? colors.mint : '#C9C9D1', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>{on ? <View style={{ width: 11, height: 11, borderRadius: 5.5, backgroundColor: colors.mint }} /> : null}</View>
              <View><Text style={{ fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20, color: '#111' }}>{l}</Text><Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 17, color: '#8E8E98', marginTop: 2 }}>{d}</Text></View>
            </Pressable>
          );
        })}
        {f.repeat === 'weeks' ? <View style={{ marginTop: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <Text style={{ flex: 1, fontFamily: fonts.medium, fontSize: 13, color: '#111' }}>{f.weeks.length ? `${Math.min(...f.weeks)}~${Math.max(...f.weeks)}주 · ${f.weeks.length}주 선택됨` : '주를 골라주세요'}</Text>
            {([['앞 8주', [1, 2, 3, 4, 5, 6, 7, 8]], ['뒤 8주', [9, 10, 11, 12, 13, 14, 15, 16]], ['전체', Array.from({ length: 16 }, (_, k) => k + 1)]] as [string, number[]][]).map(([l, w]) => {
              const on = JSON.stringify(f.weeks) === JSON.stringify(w);
              return <Pressable key={l} onPress={() => setF({ ...f, weeks: w })} style={{ marginLeft: 6, height: 25, paddingHorizontal: 9, borderRadius: 12.5, backgroundColor: on ? colors.mint : '#F2F2F5', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.medium, fontSize: 12, color: '#111' }}>{l}</Text></Pressable>;
            })}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {Array.from({ length: 16 }, (_, k) => k + 1).map(w => { const on = f.weeks.includes(w); return (
              <Pressable key={w} onPress={() => setF({ ...f, weeks: on ? f.weeks.filter(x => x !== w) : [...f.weeks, w].sort((a, b) => a - b) })} style={{ width: 35, height: 35, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#111' : 'transparent' }}>
                <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: on ? colors.mint : '#111' }}>{w}</Text>
              </Pressable>); })}
          </View>
        </View> : null}
        <SheetDone onPress={() => setSheet(null)} />
      </Sheet>
      {/* 시간 (T-06c) */}
      <Sheet visible={sheet === 'time'} onClose={() => setSheet(null)}>
        <TimeSheet from={f.from} to={f.to} onChange={(a, b) => setF({ ...f, from: a, to: b })} onDone={() => setSheet(null)} />
      </Sheet>
    </Screen>
  );
}

function TimeSheet({ from, to, onChange, onDone }: { from: string; to: string; onChange: (a: string, b: string) => void; onDone: () => void }) {
  const [side, setSide] = useState<'from' | 'to'>('from');
  const cur = side === 'from' ? from : to; const [h, m] = cur.split(':').map(Number);
  const set = (hh: number, mm: number) => { const v = `${String((hh + 24) % 24).padStart(2, '0')}:${String((mm + 60) % 60).padStart(2, '0')}`; side === 'from' ? onChange(v, to) : onChange(from, v); };
  return (
    <View>
      <Text style={SH_T}>시간</Text>
      <Text style={[SH_S, { marginBottom: 16 }]}>수업이 시작하고 끝나는 시간을 골라주세요</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(['from', 'to'] as const).map(k => { const on = side === k; return (
          <Pressable key={k} onPress={() => setSide(k)} style={{ flex: 1, height: 64, borderRadius: 14, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: on ? colors.mint : '#FBFBFB', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' }}>
            <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: '#111' }}>{k === 'from' ? '시작' : '종료'}</Text>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 20, color: '#111', marginTop: 2 }}>{k === 'from' ? from : to}</Text>
          </Pressable>); })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 16 }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 48, height: 36, borderRadius: 10, backgroundColor: '#F2F2F5' }} />
        <WheelCol w={60} items={Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))} idx={h} onPick={v => set(v, m)} />
        <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: '#8A8880', marginRight: 14 }}>시</Text>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 20, color: '#111' }}>:</Text>
        <WheelCol w={60} items={Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))} idx={Math.round(m / 5) % 12} onPick={v => set(h, v * 5)} />
        <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: '#8A8880' }}>분</Text>
      </View>
      <SheetDone onPress={onDone} />
    </View>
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
  again: { height: 33, paddingHorizontal: 14, borderRadius: 100, backgroundColor: '#FBFBFB', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', justifyContent: 'center' },
  morePill: { alignSelf: 'center', marginTop: 12, height: 40, width: 117, alignItems: 'center', borderRadius: 999, backgroundColor: colors.mint, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  menu: { position: 'absolute', width: 150, borderRadius: 14, backgroundColor: '#FBFBFB', overflow: 'hidden', boxShadow: '0px 6px 16px rgba(0,0,0,0.12)' } as any,
  menuRow: { height: 46, justifyContent: 'center', paddingHorizontal: 18 },
  delBtn: { height: 55, borderRadius: 27.5, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)' },
  delPill: { width: 87, height: 38, borderRadius: 17.9, backgroundColor: '#E3E3E3', alignItems: 'center', justifyContent: 'center', borderWidth: 0.9, borderColor: 'rgba(17,17,17,0.07)' },
  field: { fontFamily: fonts.bold, fontSize: 19, lineHeight: 27, color: '#111', paddingTop: 8, paddingBottom: 7, borderBottomWidth: 1, borderBottomColor: 'rgba(17,17,17,0.85)' },
  dayChip: { width: 45, height: 39, borderRadius: 14.5, backgroundColor: '#FBFBFB', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)' },
  q: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#ECECF0', alignItems: 'center', justifyContent: 'center', marginLeft: 'auto' },
  scanCard: { borderRadius: 14.5, overflow: 'hidden', backgroundColor: '#FBFBFB', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', marginHorizontal: 0 },
  scanLine: { position: 'absolute', left: 0, right: 0, height: 5, backgroundColor: colors.mint, shadowColor: colors.mint, shadowOpacity: 0.6, shadowRadius: 8 },
  input: { borderBottomWidth: 1, borderBottomColor: colors.black, fontFamily: fonts.medium, fontSize: 17, paddingVertical: 6, color: colors.black },
  countPill: { backgroundColor: colors.magenta, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
});

// ── 계산하지 못했어요 (T-01 426:315 · 298:4805/4986/4934/5038) — 쌓인 도미노가 흔들리다 무너져요 (한 번만) ──
// 순서: 298:4805(쌓임) → 426:315(흔들림) → 298:4986 → 298:4934 → 298:5038(무너짐). 각도는 피그마(반시계) → 화면(시계)로 뒤집었어요
const ER: { type: DominoType; f: [number, number, number][] }[] = [
  { type: 'star', f: [[243.5, 386.5, -90], [243.5, 386.5, -90], [243.5, 386.5, -90], [244.5, 386.5, -90], [246.5, 387.5, -90]] },
  { type: 'face', f: [[190.5, 331.5, -90], [192.5, 330, -89], [186, 332.5, -96], [177.5, 339.5, -119], [164, 362, -145]] },
  { type: 'penguin', f: [[250, 276.5, -90], [250.5, 272.5, -94], [251.5, 279, -69], [279, 303.5, -47], [329.5, 363, 0]] },
  { type: 'clover', f: [[172, 221.5, -90], [182, 215, -84], [130.5, 253.5, -150], [92, 318.5, -172], [71, 365, -180]] },
];
export function TimetableErrorScreen() {
  const { back, reset } = useApp();
  const top = useTopInset(); const dy = top - 59;
  const k = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      // 프로토타입: 흔들림 0.22초 → 0.28초(가속) → 0.2초 → 무너짐 0.7초(스프링)
      Animated.delay(350),
      Animated.timing(k, { toValue: 1, duration: 220, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
      Animated.timing(k, { toValue: 2, duration: 280, easing: Easing.in(Easing.quad), useNativeDriver: false }),
      Animated.timing(k, { toValue: 3, duration: 200, easing: Easing.linear, useNativeDriver: false }),
      Animated.spring(k, { toValue: 4, friction: 6, tension: 60, useNativeDriver: false }),
    ]).start();
  }, []);
  const A = (y: number) => ({ position: 'absolute' as const, top: y + dy });
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={[A(59), { left: 0, right: 0, paddingHorizontal: 28 }]}><TopBar /></View>
      {ER.map((d, i) => <KeyDomino key={d.type} type={d.type} width={55} k={k} frames={d.f} id={`er${i}`} dy={dy} />)}
      <Text style={[A(459), { left: 33, fontFamily: fonts.titleBold, fontSize: 35, lineHeight: 47, color: '#111' }]}>계산하지 못했어요</Text>
      <Text style={[A(539), { left: 28, fontFamily: fonts.regular, fontSize: 16, lineHeight: 25, color: '#111' }]}>일정 정보를 불러오는 중에 문제가 생겼어요.{'\n'}다시 시도해 주세요.</Text>
      <Pressable onPress={back} style={[A(689), { left: 29, width: 336, height: 56, borderRadius: 999, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(17,17,17,0.07)', boxShadow: '0px 6px 16px rgba(5,26,23,0.08), 0px 1px 2px rgba(0,0,0,0.04)' } as any]}>
        <Text style={{ fontFamily: fonts.title, fontSize: 15, color: '#111' }}>다시 시도</Text>
      </Pressable>
      <Pressable onPress={() => reset({ name: 'calendar' })} style={[A(763), { left: 28, width: 337, height: 55, borderRadius: 27.5, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)', boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any]}>
        <Text style={{ fontFamily: fonts.title, fontSize: 15, color: colors.mint }}>달력으로</Text>
      </Pressable>
    </View>
  );
}
