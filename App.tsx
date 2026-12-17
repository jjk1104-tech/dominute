// 앱 시작점: 폰트 불러오기 → 화면 고르기 (웹에서는 폰 모양 틀 안에 보여줘요)
import React from 'react';
import { Inter_300Light, Inter_400Regular, Inter_500Medium } from '@expo-google-fonts/inter';
import { FrameSize } from './src/lib/screen';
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
function PhoneFrame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web') return <>{children}</>;
  if (width < 600) {
    // 폰 브라우저: 주소창 때문에 화면이 852보다 작아요 → 피그마 크기(393×852) 그대로 그리고 화면에 맞게 줄여요
    const sc = Math.min(width / PHONE_W, height / PHONE_H);
    return (
      <View style={{ flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <View style={{ width: PHONE_W, height: PHONE_H, transform: [{ scale: sc }], overflow: 'hidden', backgroundColor: '#fff' }}>
          <FrameSize.Provider value={{ width: PHONE_W, height: PHONE_H }}>{children}</FrameSize.Provider>
        </View>
      </View>
    );
  }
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
