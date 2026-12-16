// A 시작: 스플래시(도미노 연쇄 → 로고 → 메인) · 온보딩 3장
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useScreenSize } from '../lib/screen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { VideoView, useVideoPlayer } from 'expo-video';
import { DominoArt, DominoType } from '../components/Domino';
import { Logo } from '../components/icons';
import { Button } from '../components/ui';
import { colors, fonts, type } from '../theme';
import { useApp } from '../state/AppState';
import { onboardingPages, Media } from '../data/media';

// ───────── 스플래시 (한 번만 재생) ─────────
// 피그마 SP-01 → 02 → 03 → 03a → 03b → 04 → 05 → 06 각 프레임의 도미노 [가운데 x, 가운데 y, 폭, 높이, 시계방향 각도, 불투명도] (화면 좌표 그대로)
const SPLASH: DominoType[] = ['star', 'face', 'penguin', 'clover'];
type SK = [number, number, number, number, number, number];
const D123: SK[][] = [
  [[71.5, 425.8, 50.8, 95.6, 0, 1], [95.7, 425.5, 63.6, 119.5, 60, 1], [-64.2, 419.1, 85.8, 161.3, 68, 1], [-160.4, 410.8, 99.6, 187.2, 69, 1], [-271.9, 400.3, 113.3, 213.1, 69, 1], [-398.2, 387.9, 127.1, 239, 70, 1], [-98, 418.1, 38.1, 71.7, 70, 0], [74.8, 366.7, 63.6, 119.5, 0, 1]],
  [[154.7, 425.8, 50.8, 95.6, 0, 1], [160.3, 415.7, 63.6, 119.5, 25, 1], [68.5, 413.5, 85.8, 161.4, 62, 1], [-5.5, 404.8, 99.6, 187.3, 63, 1], [-94.1, 394.3, 113.3, 213.2, 65, 1], [-197.5, 381.9, 127.1, 239.1, 66, 1], [-37.8, 416.3, 38.1, 71.7, 66, 0], [149.8, 366.8, 63.6, 119.5, 0, 1]],
  [[237.8, 425.4, 50.6, 94.9, 0, 1], [236.1, 423.3, 63.2, 118.6, 0, 1], [161.1, 397.8, 85.3, 160.1, 30, 1], [127.5, 389.5, 99, 185.8, 45, 1], [78.4, 385, 112.7, 211.5, 57, 1], [7.4, 378.4, 126.4, 237.2, 64, 1], [23.7, 415.3, 37.9, 71.2, 64, 0], [227.6, 366.3, 63.2, 118.6, 0, 1]],
];
// 4번(클로버) 도미노는 피그마 노드가 별 장식까지 포함(88.6×131)이라, 몸통(63×118)만 꺼내서 다른 도미노와 같은 크기로 맞춰요
const D4NODE: SK[] = [[321.1, 420.3, 70.9, 104.8, 0, 1], [340.2, 416.9, 88.6, 131, 0, 1], [255.5, 400.2, 119.6, 176.8, 0, 1], [268.2, 376.6, 138.9, 205.2, 30, 1], [279.3, 382.6, 158.1, 233.5, 60, 1], [268.7, 424.5, 177.3, 261.9, 90, 1], [102.1, 429.1, 53.2, 78.6, 90, 0], [305.7, 359.9, 88.6, 131, 0, 1]];
const D4: SK[] = D4NODE.map(([cx, cy, w, h, r, o]) => { const k = w / 88.6, dy = 6.5 * k, t = (r * Math.PI) / 180; return [cx - dy * Math.sin(t), cy + dy * Math.cos(t), w * (63 / 88.6), h * (118 / 131), r, o]; });
const DK = [...D123, D4];
// 프로토타입 시간: 0.45(가속) · 0.35 · 0.17 · 0.17 · 0.3(감속) · 0.8 · 0.7(부드럽게)
const SEG = [{ d: 450, e: Easing.in(Easing.quad), wait: 500 }, { d: 350, e: Easing.linear }, { d: 170, e: Easing.linear }, { d: 170, e: Easing.linear }, { d: 300, e: Easing.out(Easing.quad) }, { d: 800, e: Easing.inOut(Easing.quad) }, { d: 700, e: Easing.inOut(Easing.quad), wait: 500 }];
const IN = [0, 1, 2, 3, 4, 5, 6, 7];
const BASE = 63.6;
export function SplashScreen() {
  const { reset, onboarded, ready } = useApp();
  const p = useRef(new Animated.Value(0)).current;
  const [done, setDone] = useState(false);
  useEffect(() => {
    // 로딩 화면이 아니므로 한 번만 재생해요
    Animated.sequence(SEG.map((g, i) => Animated.sequence([Animated.delay(g.wait ?? 0), Animated.timing(p, { toValue: i + 1, duration: g.d, easing: g.e, useNativeDriver: false })]))).start(() => setDone(true));
  }, []);
  const I = (arr: number[]) => p.interpolate({ inputRange: IN, outputRange: arr });
  const go = () => reset(onboarded ? { name: 'calendar' } : { name: 'onboarding' });
  const H = (BASE * 103.412) / 55.0065;
  return (
    <Pressable style={{ flex: 1, backgroundColor: colors.black, overflow: 'hidden' }} onPress={done && ready ? go : undefined} accessibilityLabel="화면을 눌러 시작">
      {/* SP-06 민트 빛 (가운데 197,340) */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 197 - 150, top: 340 - 150, opacity: I([0, 0, 0, 0, 0, 0, 0, 1]) }}>
        <Svg width={300} height={300}><Defs><RadialGradient id="spGlow2" cx="150" cy="150" r="150" gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor="#0BD4C0" stopOpacity={0.35} /><Stop offset="0.6" stopColor="#0BD4C0" stopOpacity={0.12} /><Stop offset="1" stopColor="#0BD4C0" stopOpacity={0} /></RadialGradient></Defs><Circle cx={150} cy={150} r={150} fill="url(#spGlow2)" /></Svg>
      </Animated.View>
      {/* 도미노 4개 — 모두 같은 크기의 몸통으로 그려요 */}
      {DK.map((f, i) => (
        <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', width: BASE, height: H, left: Animated.subtract(I(f.map(x => x[0])), BASE / 2) as any, top: Animated.subtract(I(f.map(x => x[1])), H / 2) as any, opacity: I(f.map(x => x[5])), transform: [{ rotate: I(f.map(x => x[4])).interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] }) }, { scale: I(f.map(x => x[2] / BASE)) }] }}>
          <DominoArt type={SPLASH[i]} width={BASE} id={`spk${i}`} />
        </Animated.View>
      ))}
      {/* 로고 (SP-05 가운데 328폭 y423 → SP-06 아래 282폭 y657) */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, alignItems: 'center', top: Animated.subtract(I([423, 423, 423, 423, 423, 423, 423, 658]), 25) as any, opacity: I([0, 0, 0, 0, 0, 0, 1, 1]), transform: [{ scale: I([1, 1, 1, 1, 1, 1, 1, 282 / 328]) }] }}>
        <Logo width={328} color={colors.white} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 704, alignItems: 'center', opacity: I([0, 0, 0, 0, 0, 0, 0, 1]) }}>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 14, letterSpacing: 2.4, color: '#fff' }}>EVERY CHOICE CONNECTS.</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: 'rgba(255,255,255,0.7)', marginTop: 13 }}>모든 선택은 연결되어 있다.</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 37 }}>화면을 눌러 시작하세요</Text>
      </Animated.View>
    </Pressable>
  );
}

// ───────── 온보딩 ─────────
function MediaView({ media, bg }: { media: Media; bg: string }) {
  const { width } = useScreenSize(); const size = Math.min(width, 393);
  if (media.type === 'video') return <OnceVideo source={media.source} size={size} bg={bg} />;
  return <Image source={media.source} style={{ width: size, height: size }} resizeMode="contain" />;
}
function OnceVideo({ source, size, bg }: { source: number; size: number; bg: string }) {
  // 로딩 화면이 아니므로 한 번만 재생하고 마지막 장면에서 멈춰요
  const player = useVideoPlayer(source, p => { p.loop = false; p.muted = true; });
  useEffect(() => {
    // 영상이 준비되면 그때 재생해요 (웹은 준비 전에 play를 부르면 멈춰 있어요)
    const tryPlay = () => { try { player.play(); } catch {} };
    const sub = player.addListener('statusChange', ({ status }) => { if (status === 'readyToPlay') tryPlay(); });
    tryPlay();
    return () => sub.remove();
  }, [player]);
  return <VideoView player={player} style={{ width: size, height: size * 0.5625, backgroundColor: bg }} contentFit="cover" nativeControls={false} />;
}

export function OnboardingScreen() {
  const { finishOnboarding } = useApp();
  const { width } = useScreenSize();
  const [i, setI] = useState(0); const p = onboardingPages[i]; const last = i === onboardingPages.length - 1;
  const white = p.fg === '#FFFFFF';
  // 피그마 R-02/03/04: 미디어 위치 y = 188 / 249 / 152 (상태 표시줄 포함, 화면 맨 위 기준)
  const mediaTop = [188, 249, 152][i] ?? 188;
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: mediaTop, alignItems: 'center' }}><MediaView key={i} media={p.media} bg={p.bg} /></View>
      <Pressable onPress={finishOnboarding} style={[st.skip, { top: 74, backgroundColor: white ? 'rgba(255,255,255,0.25)' : 'rgba(11,212,192,0.35)' }]}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: p.fg }}>건너뛰기</Text>
      </Pressable>
      <View style={{ position: 'absolute', left: 28, right: 28, bottom: 34 }}>
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, letterSpacing: 1.1, color: p.fg, marginBottom: 10 }}>{p.label}</Text>
        <Text style={{ fontFamily: fonts.titleRegular, fontSize: 28, lineHeight: 36, color: p.fg, marginBottom: 12 }}>{p.title}</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 16, color: p.fg, marginBottom: 30 }}>{p.body}</Text>
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: 32 }}>
          {onboardingPages.map((_, k) => <View key={k} style={{ width: k === i ? 22 : 10, height: 3, borderRadius: 2, backgroundColor: k === i ? (white ? colors.white : colors.mint) : (white ? 'rgba(255,255,255,0.5)' : 'rgba(17,17,17,0.25)') }} />)}
        </View>
        <Button kind="secondary" label={last ? '시작하기' : '다음'} onPress={() => (last ? finishOnboarding() : setI(i + 1))} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  glow: { position: 'absolute', left: 140 - 150 + 0, top: 60 - 150, width: 300, height: 300, zIndex: 0 },
  skip: { position: 'absolute', left: 28, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
});
