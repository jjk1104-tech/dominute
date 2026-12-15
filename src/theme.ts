// 디자인 토큰 — 피그마 "06. Redesign · 캐릭터 도미" 페이지 값을 그대로 옮겼어요.
import { TextStyle } from 'react-native';

export const colors = {
  black: '#111111',
  ink: '#000000',
  white: '#FFFFFF',
  bg: '#FFFFFF',
  surface: '#FBFBFB', // 카드 바탕
  soft: '#F5F5F5', // 온보딩 1 바탕, 입력칸
  gray: '#8A8880',
  gray2: '#B3B3B3',
  line: '#E4E3DF',
  mint: '#0BD4C0', // 메인 포인트 (민트)
  mintLight: '#A8FFF6',
  magenta: '#FF2EA6', // 위험해요
  blue: '#3157FF', // 일정 / 괜찮아요
  dim: 'rgba(17,17,17,0.45)',
};

// 종류별 기본 색 (사용자가 바꿀 수 있어요)
export const kindColor: Record<string, string> = {
  class: colors.blue,
  assignment: colors.magenta,
  appointment: colors.mint,
  work: colors.black,
  chore: '#D6D4CD',
};
export const userColors = [colors.mint, colors.black, colors.white, colors.blue, colors.magenta];

// 폰트: 제목 = 에스코어드림, 본문 = SUIT, 숫자·영문 = Paperlogy (피그마와 같은 파일)
export const fonts = {
  title: 'SCoreDream-Medium',
  titleRegular: 'SCoreDream-Regular',
  titleBold: 'SCoreDream-Bold',
  light: 'SUIT-Light',
  regular: 'SUIT-Regular',
  medium: 'SUIT-Medium',
  semibold: 'SUIT-SemiBold',
  bold: 'SUIT-Bold',
  num: 'Paperlogy-4Regular',
  numMedium: 'Paperlogy-5Medium',
  numSemibold: 'Paperlogy-6SemiBold',
  numLight: 'Paperlogy-3Light',
  numBold: 'Paperlogy-7Bold',
  titleLight: 'SCoreDream-Light',
  inter: 'Inter_500Medium',
  interLight: 'Inter_300Light',
  interRegular: 'Inter_400Regular',
};

const t = (fontFamily: string, fontSize: number, extra: TextStyle = {}): TextStyle => ({ fontFamily, fontSize, color: colors.black, ...extra });
export const type = {
  label: t(fonts.num, 12, { letterSpacing: 1.2 }), // NEW, SETTINGS …
  hero: t(fonts.title, 35, { lineHeight: 46 }), // 새 일정, 왜 부족한가요?
  heroRegular: t(fonts.titleRegular, 42, { lineHeight: 52 }), // 설정
  title: t(fonts.semibold, 19, { lineHeight: 26 }),
  subtitle: t(fonts.medium, 16, { lineHeight: 22 }),
  body: t(fonts.regular, 15, { lineHeight: 22 }),
  bodyMedium: t(fonts.medium, 15, { lineHeight: 22 }),
  small: t(fonts.regular, 14, { lineHeight: 20 }),
  caption: t(fonts.light, 13, { lineHeight: 18, color: colors.gray }),
  tiny: t(fonts.light, 11, { lineHeight: 15, color: colors.gray }),
  month: t(fonts.num, 42, { lineHeight: 52 }), // December
  date: t(fonts.num, 64, { lineHeight: 76 }), // 12.04
  big: t(fonts.numMedium, 70, { lineHeight: 80 }), // 3h
  num: t(fonts.numSemibold, 25, { lineHeight: 30 }),
};

export const radius = { card: 13, sheet: 24, pill: 999, tile: 10 };
export const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.12,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 3 },
  elevation: 3,
};
export const SCREEN_PAD = 28;
