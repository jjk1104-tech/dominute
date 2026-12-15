// 하단 탭 — 피그마 Frame 126 (321:718) / Frame 6 (321:526) 값 그대로
//  · 337×55 검정 알약, 민트 테두리 10% + 안쪽 민트 빛 + 그림자
//  · 아이템 위치 x = 25 / 87 / (가운데 클로버 149, 38×38) / 205 / 267
//  · 선택된 탭: 민트 22% 원(44) + 아이콘이 위로 5px 올라가 민트색 + 아래 민트 점(지름 5)
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useApp } from '../state/AppState';

type Tab = 'calendar' | 'today' | 'goals' | 'settings';
const MINT = '#0BD4C0';

function Icon({ name, color }: { name: Tab; color: string }) {
  const sw = { strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none', stroke: color };
  if (name === 'calendar') return (
    <Svg width={44} height={44} viewBox="0 0 44 44">
      <Path d="M12 19.41C12 15.67 13.61 14.06 17.35 14.06H26.65C30.4 14.06 32 15.67 32 19.41V26.94C32 30.69 30.4 32.29 26.65 32.29H17.35C13.61 32.29 12 30.69 12 26.94V19.41Z" strokeWidth={1.5} {...sw} />
      <Path d="M17.29 11.71V16.41M26.71 11.71V16.41M12 19.94H32" strokeWidth={1.5} {...sw} />
      {[[17.29, 24.06], [22, 24.06], [26.71, 24.06], [17.29, 28.18], [22, 28.18]].map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={1.18} fill={color} />)}
    </Svg>
  );
  if (name === 'today') return (
    <Svg width={44} height={44} viewBox="0 0 44 44">
      <Circle cx={22} cy={22} r={5.56} strokeWidth={2.08} {...sw} />
      <Path d="M31.72 22H34.5M28.88 28.88L30.83 30.83M22 31.72V34.5M15.12 28.88L13.17 30.83M12.28 22H9.5M15.12 15.13L13.17 13.17M22 12.28V9.5M28.88 15.13L30.83 13.17" strokeWidth={2.08} {...sw} />
    </Svg>
  );
  if (name === 'goals') return (
    <Svg width={44} height={44} viewBox="0 0 44 44">
      <Path d="M14.77 11.16H29.23V18.71C29.23 20.63 28.47 22.47 27.11 23.83C25.76 25.18 23.92 25.94 22 25.94C20.08 25.94 18.24 25.18 16.89 23.83C15.53 22.47 14.77 20.63 14.77 18.71V11.16Z" strokeWidth={1.97} {...sw} />
      <Path d="M14.77 13.46H13.13C12.43 13.46 11.76 13.73 11.27 14.23C10.78 14.72 10.5 15.39 10.5 16.09C10.5 16.78 10.78 17.45 11.27 17.94C11.76 18.44 12.43 18.71 13.13 18.71H14.77M29.23 13.46H30.87C31.57 13.46 32.24 13.73 32.73 14.23C33.22 14.72 33.5 15.39 33.5 16.09C33.5 16.78 33.22 17.45 32.73 17.94C32.24 18.44 31.57 18.71 30.87 18.71H29.23M22 25.94V31.86M17.4 32.84H26.6" strokeWidth={1.97} {...sw} />
    </Svg>
  );
  return (
    <Svg width={44} height={44} viewBox="0 0 44 44">
      <Path d="M18.89 13.47C19.39 13.17 19.64 12.8 19.72 12.24L19.85 11.38C20.01 10.34 20.53 9.91 21.56 9.91H22.43C23.47 9.91 23.98 10.34 24.14 11.38L24.27 12.24C24.35 12.8 24.6 13.17 25.11 13.47L27.83 15.04C28.34 15.33 28.77 15.36 29.31 15.15L30.14 14.83C31.1 14.46 31.74 14.68 32.25 15.57L32.69 16.34C33.21 17.22 33.09 17.89 32.28 18.53L31.59 19.09C31.14 19.45 30.94 19.86 30.94 20.43V23.57C30.94 24.16 31.14 24.55 31.59 24.91L32.28 25.47C33.09 26.12 33.21 26.78 32.69 27.66L32.25 28.43C31.74 29.32 31.1 29.54 30.14 29.17L29.31 28.85C28.77 28.64 28.34 28.67 27.83 28.96L25.11 30.53C24.6 30.83 24.35 31.2 24.27 31.77L24.14 32.63C23.98 33.64 23.47 34.09 22.43 34.09H21.56C20.53 34.09 20.01 33.64 19.85 32.63L19.72 31.77C19.64 31.2 19.39 30.83 18.89 30.53L16.16 28.96C15.66 28.67 15.22 28.64 14.68 28.85L13.86 29.17C12.89 29.54 12.26 29.32 11.74 28.43L11.31 27.66C10.79 26.78 10.92 26.12 11.73 25.47L12.4 24.91C12.85 24.55 13.05 24.16 13.05 23.57V20.43C13.05 19.86 12.85 19.45 12.4 19.09L11.73 18.53C10.92 17.89 10.79 17.22 11.31 16.34L11.74 15.57C12.26 14.68 12.89 14.46 13.86 14.83L14.68 15.15C15.22 15.36 15.66 15.33 16.16 15.04L18.89 13.47Z" strokeWidth={1.98} {...sw} />
      <Circle cx={22} cy={22} r={3.97} strokeWidth={1.98} {...sw} />
    </Svg>
  );
}

function CenterClover() {
  return (
    <Svg width={38} height={38} viewBox="0 0 38 38">
      <Path d="M27.4966 8.58202C27.4966 13.3217 23.6543 17.164 18.9146 17.164C14.1749 17.164 10.3326 13.3217 10.3326 8.58202C10.3326 3.8423 14.1749 0 18.9146 0C23.6543 0 27.4966 3.8423 27.4966 8.58202Z" fill={MINT} />
      <Path d="M27.4966 29.418C27.4966 34.1577 23.6543 38 18.9146 38C14.1749 38 10.3326 34.1577 10.3326 29.418C10.3326 24.6783 14.1749 20.836 18.9146 20.836C23.6543 20.836 27.4966 24.6783 27.4966 29.418Z" fill={MINT} />
      <Path d="M29.418 27.582C24.6783 27.582 20.836 23.7397 20.836 19C20.836 14.2603 24.6783 10.418 29.418 10.418C34.1577 10.418 38 14.2603 38 19C38 23.7397 34.1577 27.582 29.418 27.582Z" fill={MINT} />
      <Path d="M8.58202 27.582C3.8423 27.582 0 23.7397 0 19C0 14.2603 3.8423 10.418 8.58202 10.418C13.3217 10.418 17.164 14.2603 17.164 19C17.164 23.7397 13.3217 27.582 8.58202 27.582Z" fill={MINT} />
      <Path d="M11.9551 12.0404H25.8742V25.9595H11.9551V12.0404Z" fill={MINT} />
      <Line x1={19.125} y1={13} x2={19.125} y2={25} strokeWidth={2} strokeLinecap="round" stroke="#000" />
      <Line x1={25} y1={18.25} x2={13} y2={18.25} strokeWidth={2} strokeLinecap="round" stroke="#000" />
    </Svg>
  );
}

const POS: Record<Tab, number> = { calendar: 25, today: 87, goals: 205, settings: 267 };
const LABEL: Record<Tab, string> = { calendar: '달력', today: '오늘', goals: '목표', settings: '설정' };

export function BottomTab({ active }: { active: Tab }) {
  const { reset, navigate } = useApp();
  return (
    <View pointerEvents="box-none" style={st.wrap}>
      <View style={[st.bar, { boxShadow: 'inset 0px 1px 4px #0BD4C0, 0px 1px 2px rgba(0,0,0,0.04), 0px 6px 16px rgba(0,0,0,0.08)' } as any]}>
        {(Object.keys(POS) as Tab[]).map(t => {
          const on = active === t;
          return (
            <Pressable key={t} onPress={() => reset({ name: t })} accessibilityLabel={LABEL[t]} style={[st.item, { left: POS[t] }, on && { backgroundColor: 'rgba(11,212,192,0.22)' }]}>
              <View style={on ? { transform: [{ translateY: -5 }] } : null}><Icon name={t} color={on ? MINT : '#FFFFFF'} /></View>
              {on ? <View style={st.dot} /> : null}
            </Pressable>
          );
        })}
        <Pressable onPress={() => navigate({ name: 'add' })} accessibilityLabel="일정 추가" style={{ position: 'absolute', left: 149, top: 8 }}><CenterClover /></Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 26, alignItems: 'center' },
  bar: { width: 337, height: 55, borderRadius: 27.5, backgroundColor: '#000000', borderWidth: 1, borderColor: 'rgba(168,255,246,0.1)' },
  item: { position: 'absolute', top: 5, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 32.5, left: 19.5, width: 5, height: 5, borderRadius: 2.5, backgroundColor: MINT },
});
