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
export function SplashScreen() {
  const { reset, onboarded, ready } = useApp();
  const fall = useRef(SPLASH.map(() => new Animated.Value(0))).current;
  const cam = useRef(new Animated.Value(0)).current; // 0 → 1: 오른쪽으로 이동 + 확대
  const chain = useRef(new Animated.Value(1)).current; // 연쇄 장면 투명도
  const logo = useRef(new Animated.Value(0)).current;
  const main = useRef(new Animated.Value(0)).current; // 0 → 1: 메인 배치로
  const [done, setDone] = useState(false);

  useEffect(() => {
    const t = (v: Animated.Value, to: number, duration: number, delay = 0, easing = Easing.inOut(Easing.cubic)) =>
      Animated.timing(v, { toValue: to, duration, delay, easing, useNativeDriver: false });
    Animated.sequence([
      Animated.delay(500),
      Animated.parallel([
        t(cam, 1, 1500, 0),
        Animated.stagger(300, fall.map((v, i) => t(v, i === 3 ? 90 : 66 - i * 2, 450, 0, Easing.in(Easing.quad)))),
      ]),
      Animated.delay(250),
      Animated.parallel([t(chain, 0, 500), t(logo, 1, 600, 150)]),
      Animated.delay(900),
      t(main, 1, 700),
    ]).start(() => setDone(true));
  }, []);

  const go = () => reset(onboarded ? { name: 'calendar' } : { name: 'onboarding' });
  const scale = cam.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] });
  const tx = cam.interpolate({ inputRange: [0, 1], outputRange: [0, -90] });
  const logoY = main.interpolate({ inputRange: [0, 1], outputRange: [0, 200] });
  const sub = main;
  return (
    <Pressable style={{ flex: 1, backgroundColor: colors.black }} onPress={done && ready ? go : undefined} accessibilityLabel="화면을 눌러 시작">
      {/* 연쇄 장면 */}
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', opacity: chain, transform: [{ translateX: tx }, { scale }] }]}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 18 }}>
          {SPLASH.map((d, i) => (
            <Animated.View key={d} style={{ transformOrigin: 'right bottom', transform: [{ rotate: fall[i].interpolate({ inputRange: [0, 90], outputRange: ['0deg', '90deg'] }) }] }}>
              <DominoArt type={d} width={40} id={`sp${i}`} />
            </Animated.View>
          ))}
        </View>
      </Animated.View>
      {/* 메인: 도미노 4개 + 로고 + 태그라인 */}
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', opacity: logo }]}>
        <Animated.View style={{ position: 'absolute', top: '36%', flexDirection: 'row', gap: 13, opacity: sub, transform: [{ translateY: sub.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
          <View pointerEvents="none" style={st.glow}><Svg width={300} height={300}><Defs><RadialGradient id="spGlow" cx="150" cy="150" r="150" gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor="#0BD4C0" stopOpacity={0.32} /><Stop offset="1" stopColor="#0BD4C0" stopOpacity={0} /></RadialGradient></Defs><Circle cx={150} cy={150} r={150} fill="url(#spGlow)" /></Svg></View>
          {(['star', 'face', 'penguin', 'clover'] as DominoType[]).map((d, i) => <View key={d} style={{ position: 'relative', zIndex: 1 }}><DominoArt type={d} width={63} id={`spm${i}`} /></View>)}
        </Animated.View>
        <Animated.View style={{ transform: [{ translateY: logoY }] }}><Logo width={282} color={colors.white} /></Animated.View>
        <Animated.View style={{ position: 'absolute', bottom: 64, alignItems: 'center', opacity: sub }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 14, letterSpacing: 2, color: colors.white, marginBottom: 12 }}>EVERY CHOICE CONNECTS.</Text>
          <Text style={[type.small, { color: 'rgba(255,255,255,0.7)', marginBottom: 40 }]}>모든 선택은 연결되어 있다.</Text>
          <Text style={[type.caption, { color: 'rgba(255,255,255,0.5)' }]}>화면을 눌러 시작하세요</Text>
        </Animated.View>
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
