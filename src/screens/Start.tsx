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
const SPLASH: DominoType[] = ['star', 'face', 'penguin', 'clover'];
// 피그마 SP-01 → SP-02 → SP-03 → SP-03a → SP-03b → SP-04 → SP-05 → SP-06 키프레임 값 그대로 (World 좌표, 카메라 = 이동 + 확대)
const KF = {
  wx: [46, -3, -208, -329, -465, -615, -163, -163], wy: [378, 364, 329, 305, 279, 251, 377, 251], k: [1, 1.25, 1.688, 1.958, 2.229, 2.5, 0.75, 0.75],
  d: [
    { cx: [25, 79, 86, 86, 86, 87, 87, 317], cy: [48, 49, 54, 54, 54, 55, 55, 154], rot: [0, -60, -68, -69, -69, -70, -70, 0], s: 85 / 51 },
    { cx: [109, 131, 164, 165, 166, 167, 167, 417], cy: [48, 41, 50, 51, 52, 52, 52, 154], rot: [0, -25, -62, -63, -65, -66, -66, 0], s: 85 / 51 },
    { cx: [192, 192, 219, 233, 244, 249, 249, 521], cy: [47, 47, 41, 43, 47, 51, 51, 154], rot: [0, 0, -30, -45, -57, -64, -64, 0], s: 84 / 51 },
    { cx: [275, 275, 275, 305, 334, 354, 354, 625], cy: [42, 42, 42, 36, 46, 69, 69, 145], rot: [0, 0, 0, -30, -60, -90, -90, 0], s: 118 / 71 },
  ],
  dOp: [1, 1, 1, 1, 1, 1, 0, 1],
  logoOp: [0, 0, 0, 0, 0, 0, 1, 1], logoY: [423, 423, 423, 423, 423, 423, 423, 657], logoW: [328, 328, 328, 328, 328, 328, 328, 282],
  subOp: [0, 0, 0, 0, 0, 0, 0, 1],
};
// 각 키프레임까지 걸리는 시간 (ms) — 쓰러짐은 이어지게, 로고 한 번 보여준 뒤 메인으로
const SEG = [{ d: 400, wait: 500 }, { d: 400 }, { d: 260 }, { d: 260 }, { d: 260 }, { d: 750, wait: 150 }, { d: 650, wait: 750 }];
const IN = [0, 1, 2, 3, 4, 5, 6, 7];
export function SplashScreen() {
  const { reset, onboarded, ready } = useApp();
  const p = useRef(new Animated.Value(0)).current;
  const [done, setDone] = useState(false);
  useEffect(() => {
    // 로딩 화면이 아니므로 한 번만 재생해요
    Animated.sequence(SEG.map((g, i) => Animated.sequence([Animated.delay(g.wait ?? 0), Animated.timing(p, { toValue: i + 1, duration: g.d, easing: i >= 5 ? Easing.inOut(Easing.cubic) : Easing.in(Easing.quad), useNativeDriver: false })])))
      .start(() => setDone(true));
  }, []);
  const I = (arr: number[]) => p.interpolate({ inputRange: IN, outputRange: arr });
  // 카메라·도미노는 SP-05 자세에 먼저(5.6) 도착 → 그 자리에서 마지막 도미노 클로버와 로고 클로버가 겹치며 바뀌어요
  const IN2 = [0, 1, 2, 3, 4, 5, 5.6, 6, 7];
  const J = (arr: number[]) => p.interpolate({ inputRange: IN2, outputRange: [...arr.slice(0, 7), arr[6], arr[7]] });
  const go = () => reset(onboarded ? { name: 'calendar' } : { name: 'onboarding' });
  return (
    <Pressable style={{ flex: 1, backgroundColor: colors.black, overflow: 'hidden' }} onPress={done && ready ? go : undefined} accessibilityLabel="화면을 눌러 시작">
      {/* SP-06 민트 빛 (c 197,340 · 180) */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 197 - 150, top: 340 - 150, opacity: I(KF.subOp) }}>
        <Svg width={300} height={300}><Defs><RadialGradient id="spGlow2" cx="150" cy="150" r="150" gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor="#0BD4C0" stopOpacity={0.35} /><Stop offset="0.6" stopColor="#0BD4C0" stopOpacity={0.12} /><Stop offset="1" stopColor="#0BD4C0" stopOpacity={0} /></RadialGradient></Defs><Circle cx={150} cy={150} r={150} fill="url(#spGlow2)" /></Svg>
      </Animated.View>
      {/* World: 도미노 4개 (카메라 이동·확대) */}
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: 720, height: 208, transformOrigin: '0px 0px', transform: [{ translateX: J(KF.wx) }, { translateY: J(KF.wy) }, { scale: J(KF.k) }] } as any}>
        {KF.d.map((d, i) => {
          const big = i === 3; const w = big ? 56 : 51, h = big ? 105 : 96;
          const sc = p.interpolate({ inputRange: [0, 6, 7], outputRange: [1, 1, d.s] });
          return (
            <Animated.View key={i} style={{ position: 'absolute', left: Animated.subtract(J(d.cx), w / 2) as any, top: Animated.subtract(J(d.cy), h / 2) as any, width: w, height: h, opacity: p.interpolate({ inputRange: i === 3 ? [0, 5.62, 5.95, 6, 6.6, 7] : [0, 5, 5.35, 6, 6.6, 7], outputRange: [1, 1, 0, 0, 0, 1] }), transform: [{ rotate: p.interpolate({ inputRange: IN2, outputRange: [...d.rot.slice(0, 7), d.rot[6], d.rot[7]].map(r => `${-r}deg`) }) }, { scale: sc }] }}>
              <DominoArt type={SPLASH[i]} width={w} id={`spk${i}`} />
            </Animated.View>
          );
        })}
      </Animated.View>
      {/* 로고 (SP-05 가운데 → SP-06 아래로) */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, alignItems: 'center', top: Animated.subtract(I(KF.logoY), 25) as any, opacity: p.interpolate({ inputRange: [0, 5.6, 5.92, 7], outputRange: [0, 0, 1, 1] }), transform: [{ scale: p.interpolate({ inputRange: [0, 6, 7], outputRange: [1, 1, 282 / 328] }) }] }}>
        <Logo width={328} color={colors.white} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 704, alignItems: 'center', opacity: I(KF.subOp) }}>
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
