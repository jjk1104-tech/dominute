// 앱 시작점: 폰트 불러오기 → 화면 고르기 (웹에서는 폰 모양 틀 안에 보여줘요)
import React from 'react';
import { Inter_300Light, Inter_400Regular, Inter_500Medium } from '@expo-google-fonts/inter';
import { FrameSize, frameZoom } from './src/lib/screen';
import { ActivityIndicator, Platform, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Montserrat_400Regular, Montserrat_500Medium, Montserrat_600SemiBold } from '@expo-google-fonts/montserrat';
import { AppProvider, useApp } from './src/state/AppState';
import { ToastHost } from './src/components/ui';
import { PortalProvider } from './src/components/Portal';
import { OnboardingScreen, SplashScreen } from './src/screens/Start';
import { TimetableDoneScreen, TimetableShotScreen, TimetableEditScreen, TimetableImportScreen, TimetablePasteScreen, TimetableResultScreen, TimetableScanScreen, TimetableErrorScreen } from './src/screens/Timetable';
import { CalendarScreen, DayScreen, TodayScreen, RiskListScreen } from './src/screens/Calendar';
import { AddEventScreen } from './src/screens/AddEvent';
import { AdjustScreen, AlternativesScreen, AppliedScreen, CheckingScreen, ReasonScreen, WarningScreen } from './src/screens/Chain';
import { DetailScreen, DoneScreen } from './src/screens/Event';
import { GoalsScreen } from './src/screens/Goals';
import { MyDayScreen, SettingDetailScreen, SettingsScreen } from './src/screens/Settings';

function Router() {
  const { route: r } = useApp();
  switch (r.name) {
    case 'splash': return <SplashScreen />;
    case 'onboarding': return <OnboardingScreen />;
    case 'ttImport': return <TimetableImportScreen />;
    case 'ttPaste': return <TimetablePasteScreen />;
    case 'ttScan': return <TimetableScanScreen />;
    case 'ttResult': return <TimetableResultScreen />;
    case 'ttDone': return <TimetableDoneScreen />;
    case 'ttShot': return <TimetableShotScreen />;
    case 'ttError': return <TimetableErrorScreen />;
    case 'risks': return <RiskListScreen key={r.ym} tab={r.tab} ym={r.ym} />;
    case 'classEdit': return <TimetableEditScreen key={r.id} eventId={r.id} />;
    case 'myday': return <MyDayScreen />;
    case 'ttEdit': return <TimetableEditScreen key={String(r.idx)} idx={r.idx} />;
    case 'calendar': return <CalendarScreen />;
    case 'today': return <TodayScreen />;
    case 'day': return <DayScreen key={r.date} date={r.date} />;
    case 'add': return <AddEventScreen key={r.editId ?? 'new'} date={r.date} editId={r.editId} />;
    case 'checking': return <CheckingScreen />;
    case 'warning': return <WarningScreen />;
    case 'reason': return <ReasonScreen />;
    case 'alternatives': return <AlternativesScreen />;
    case 'adjust': return <AdjustScreen />;
    case 'applied': return <AppliedScreen />;
    case 'detail': return <DetailScreen key={r.id} id={r.id} />;
    case 'done': return <DoneScreen id={r.id} />;
    case 'goals': return <GoalsScreen />;
    case 'settings': return <SettingsScreen />;
    case 'setting': return <SettingDetailScreen key={r.key} k={r.key} />;
  }
}

function Shell() {
  const { route, ready } = useApp();
  const dark = route.name === 'splash';
  if (!ready) return <View style={{ flex: 1, backgroundColor: '#111' }} />;
  return (
    <View style={{ flex: 1, backgroundColor: dark ? '#111111' : '#FFFFFF' }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <PortalProvider>
        <Router />
        <ToastHost />
      </PortalProvider>
    </View>
  );
}

// 웹(발표용): 넓은 화면에서는 393×852 폰 틀 안에 앱을 보여줘요
const PHONE_W = 393, PHONE_H = 852, BEZEL = 10;
// 폰(브라우저·홈 화면 앱): 실제로 보이는 화면 크기를 직접 재서 채워요.
// 폭을 피그마 393에 맞춰 키우고, 화면이 피그마보다 길면 그만큼 아래로 늘려요. 더 짧으면 393×852 전체가 보이도록 줄여요.
// (아이폰 홈 화면 앱은 창 높이 값이 실제 보이는 높이와 달라서, 화면에 고정한 상자의 실제 크기를 써요)
function PhoneFill({ children }: { children: React.ReactNode }) {
  const [box, setBox] = React.useState<{ w: number; h: number } | null>(null);
  const zoomRef = React.useRef<any>(null);
  const sc = box ? (box.h / box.w >= PHONE_H / PHONE_W - 0.01 ? box.w / PHONE_W : Math.min(box.w / PHONE_W, box.h / PHONE_H)) : 1;
  const tall = box ? box.h / box.w >= PHONE_H / PHONE_W - 0.01 : true;
  const fh = box && tall ? box.h / sc : PHONE_H;
  // transform: scale 대신 CSS zoom 으로 키워요.
  // transform 은 그림만 키워서 아이폰에서 영상이 안 그려지거나 터치 위치가 어긋나는 문제가 있었어요. zoom 은 실제 크기로 다시 배치해요.
  React.useLayoutEffect(() => { const el = zoomRef.current as HTMLElement | null; if (el && el.style) (el.style as any).zoom = String(sc); frameZoom.z = sc; }, [sc, box]);
  return (
    <View onLayout={e => { const w = Math.round(e.nativeEvent.layout.width), h = Math.round(e.nativeEvent.layout.height); if (!box || Math.abs(box.w - w) > 1 || Math.abs(box.h - h) > 1) setBox({ w, h }); }}
      style={{ position: 'fixed', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: '#fff', overflow: 'hidden', alignItems: 'center', justifyContent: tall ? 'flex-start' : 'center' } as any}>
      {box ? (
        <View ref={zoomRef} style={{ width: PHONE_W, height: fh, overflow: 'hidden', backgroundColor: '#fff' }}>
          <FrameSize.Provider value={{ width: PHONE_W, height: fh }}>{children}</FrameSize.Provider>
        </View>
      ) : null}
    </View>
  );
}

function PhoneFrame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web') return <>{children}</>;
  if (width < 600) return <PhoneFill>{children}</PhoneFill>;
  // 안쪽 화면은 항상 아이폰 크기(393×852) 그대로 두고, 창이 작으면 틀 전체를 같은 비율로 줄여요
  const outerW = PHONE_W + BEZEL * 2, outerH = PHONE_H + BEZEL * 2;
  const scale = Math.min(1, (height - 32) / outerH, (width - 32) / outerW);
  return (
    <View style={{ flex: 1, backgroundColor: '#E9E8E4', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <View style={{ width: outerW, height: outerH, transform: [{ scale }], borderRadius: 54, overflow: 'hidden', borderWidth: BEZEL, borderColor: '#111', backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 40 }}>
        <FrameSize.Provider value={{ width: PHONE_W, height: PHONE_H }}>{children}</FrameSize.Provider>
      </View>
    </View>
  );
}

// 홈 화면에 추가하면 앱처럼 열리게 (아이콘 · 이름 · 전체 화면 · 오프라인)
function setupInstallableWeb() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const B = '/dominute/';
  const add = (tag: 'link' | 'meta', attrs: Record<string, string>) => {
    const key = tag === 'link' ? `link[rel="${attrs.rel}"]` : `meta[name="${attrs.name}"]`;
    const el = (document.head.querySelector(key) as HTMLElement) ?? document.head.appendChild(document.createElement(tag));
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  };
  add('link', { rel: 'manifest', href: B + 'manifest.json' });
  add('link', { rel: 'apple-touch-icon', href: B + 'apple-touch-icon.png' });
  add('link', { rel: 'icon', href: B + 'favicon-32.png' });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'Do.minute' });
  add('meta', { name: 'theme-color', content: '#FFFFFF' });
  add('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover' });
  document.title = 'Do.minute plan';
  // 두 번 톡 확대 · 두 손가락 확대를 막아요 (아이폰은 user-scalable=no 를 무시해서 화면이 커지고 터치가 어긋났어요)
  const css = document.createElement('style');
  css.textContent = 'html,body,#root{position:fixed;left:0;top:0;right:0;bottom:0;overflow:hidden;margin:0}html,body{touch-action:manipulation;overscroll-behavior:none;-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}';
  document.head.appendChild(css);
  const stop = (e: Event) => e.preventDefault();
  document.addEventListener('gesturestart', stop, { passive: false } as any);
  document.addEventListener('gesturechange', stop, { passive: false } as any);
  document.addEventListener('touchmove', (e: TouchEvent) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register(B + 'sw.js', { scope: B }).catch(() => {});
}
setupInstallableWeb();

export default function App() {
  const [loaded] = useFonts({
    'SUIT-Light': require('./assets/fonts/SUIT-Light.otf'), 'SUIT-Regular': require('./assets/fonts/SUIT-Regular.otf'),
    'SUIT-Medium': require('./assets/fonts/SUIT-Medium.otf'), 'SUIT-SemiBold': require('./assets/fonts/SUIT-SemiBold.otf'), 'SUIT-Bold': require('./assets/fonts/SUIT-Bold.otf'),
    'SCoreDream-Light': require('./assets/fonts/SCoreDream-Light.otf'), 'SCoreDream-Regular': require('./assets/fonts/SCoreDream-Regular.otf'),
    'SCoreDream-Medium': require('./assets/fonts/SCoreDream-Medium.otf'), 'SCoreDream-Bold': require('./assets/fonts/SCoreDream-Bold.otf'),
    Montserrat_400Regular, Montserrat_500Medium, Montserrat_600SemiBold,
    'Paperlogy-3Light': require('./assets/fonts/Paperlogy-3Light.ttf'), 'Paperlogy-4Regular': require('./assets/fonts/Paperlogy-4Regular.ttf'),
    'Paperlogy-5Medium': require('./assets/fonts/Paperlogy-5Medium.ttf'), 'Paperlogy-6SemiBold': require('./assets/fonts/Paperlogy-6SemiBold.ttf'), 'Paperlogy-7Bold': require('./assets/fonts/Paperlogy-7Bold.ttf'),
    Inter_300Light, Inter_400Regular, Inter_500Medium,
  });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#0BD4C0" /></View>;
  return (
    <SafeAreaProvider>
      <PhoneFrame>
        <AppProvider><Shell /></AppProvider>
      </PhoneFrame>
    </SafeAreaProvider>
  );
}
