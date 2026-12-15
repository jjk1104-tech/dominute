// 새 도미노 캐릭터 5종 (피그마 도형 그대로) + 넘어지기/세우기 애니메이션
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, Ellipse, G, Path, Rect, Circle } from 'react-native-svg';

export type DominoType = 'star' | 'face' | 'penguin' | 'spark' | 'clover';
// star = 핑크 별 얼굴(1), face = 블루 동그라미(2), penguin = 민트 머리(3), spark = 흰 별(4), clover = 민트·검정 클로버(5)
const W = 55.0065, H = 103.412, R = 10.1838;
const STAR8 = 'M26.7742 3.23262C26.9472 2.42842 28.0946 2.42842 28.2676 3.23261L29.3304 8.17298C30.1543 12.0028 34.5546 13.8254 37.8453 11.6999L42.0902 8.95811C42.7812 8.5118 43.5925 9.32312 43.1462 10.0141L40.4043 14.259C38.2788 17.5497 40.1015 21.9499 43.9313 22.7738L48.8717 23.8367C49.6759 24.0097 49.6759 25.1571 48.8717 25.3301L43.9313 26.3929C40.1015 27.2168 38.2788 31.6171 40.4043 34.9078L43.1462 39.1527C43.5925 39.8437 42.7812 40.655 42.0902 40.2087L37.8453 37.4668C34.5546 35.3413 30.1543 37.164 29.3304 40.9938L28.2676 45.9342C28.0946 46.7384 26.9472 46.7384 26.7742 45.9342L25.7113 40.9938C24.8874 37.164 20.4872 35.3413 17.1965 37.4668L12.9516 40.2087C12.2606 40.655 11.4493 39.8437 11.8956 39.1527L14.6374 34.9078C16.7629 31.6171 14.9403 27.2168 11.1105 26.3929L6.17012 25.3301C5.36592 25.1571 5.36592 24.0097 6.17011 23.8367L11.1105 22.7738C14.9403 21.9499 16.7629 17.5497 14.6374 14.259L11.8956 10.0141C11.4493 9.32312 12.2606 8.51179 12.9516 8.95811L17.1965 11.6999C20.4872 13.8254 24.8874 12.0028 25.7113 8.17298L26.7742 3.23262Z';
const STAR4 = 'M40.356 10.534C43.142 9.584 45.813 12.229 44.892 15.024L41.113 26.485C40.87 27.222 40.874 28.017 41.124 28.751L45.019 40.174C45.968 42.96 43.324 45.631 40.529 44.71L29.067 40.931C28.331 40.688 27.535 40.692 26.801 40.942L15.379 44.837C12.593 45.786 9.922 43.142 10.843 40.347L14.622 28.885C14.865 28.149 14.861 27.353 14.611 26.619L10.716 15.197C9.766 12.411 12.411 9.74 15.206 10.661L26.667 14.44C27.404 14.683 28.2 14.679 28.934 14.429L40.356 10.534Z';
const SPARK = 'M27.5 5 C29.2 19.5 32.5 23.3 47 25.8 C32.5 28.3 29.2 32.1 27.5 46.6 C25.8 32.1 22.5 28.3 8 25.8 C22.5 23.3 25.8 19.5 27.5 5 Z';

// mono: 스캔 전 모습 (피그마 T-06 — 민트·회색 두 색으로만 보여요)
const MONO: Record<string, string> = { '#0BD4C0': '#4ED3C5', '#111111': '#BDBDBD', '#3157FF': '#8FF5EA', '#FF2EA6': '#C4C4C4', '#FFFFFF': '#8FF5EA' };
export function DominoArt({ type, width = 55, id = 'd', mono }: { type: DominoType; width?: number; id?: string; mono?: boolean }) {
  const h = (width * H) / W; const cid = `clip-${id}-${type}${mono ? '-m' : ''}`;
  const c = (x: string) => (mono ? MONO[x] ?? x : x);
  return (
    <Svg width={width} height={h} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <ClipPath id={cid}><Rect width={W} height={H} rx={R} /></ClipPath>
        <ClipPath id={`${cid}-b`}><Rect y={51.706} width={W} height={51.706} /></ClipPath>
        <ClipPath id={`${cid}-t`}><Rect width={W} height={51.706} /></ClipPath>
      </Defs>
      <G clipPath={`url(#${cid})`}>
        {type === 'star' && (<>
          <Rect width={W} height={H} fill={c("#FF2EA6")} />
          <Path d={STAR8} fill={c("#3157FF")} />
          <Path d="M55.0938 50.5352H0L27.5469 76.4616L55.0938 50.5352Z" fill={c("#3157FF")} />
          <Path d="M0 103.412H55.0938L27.5469 76.4602Z" fill={c("#3157FF")} />
          <Path d="M32.6211 17.5859H34.5746L34.199 24.4985H33.0343Z" fill={c("#FF2EA6")} />
          <Path d="M20.5234 17.5859H22.477L22.1013 24.4985H20.9367Z" fill={c("#FF2EA6")} />
          <Rect x={20.97} y={25.02} width={1.13} height={0.83} fill={c("#FF2EA6")} /><Rect x={33.07} y={25.02} width={1.13} height={0.83} fill={c("#FF2EA6")} />
        </>)}
        {type === 'face' && (<>
          <Rect width={W} height={H} fill={c("#3157FF")} />
          <Circle cx={27.23} cy={21.82} r={17.74} fill={c("#FF2EA6")} />
          <Rect x={19.76} y={17.59} width={2.16} height={5.4} rx={1.08} fill={c("#3157FF")} />
          <Rect x={32.18} y={17.59} width={2.16} height={5.4} rx={1.08} fill={c("#3157FF")} />
          <Rect x={0} y={51.61} width={27.55} height={25.93} fill={c("#FF2EA6")} />
          <Rect x={27.86} y={77.54} width={27.2} height={26} fill={c("#FF2EA6")} />
        </>)}
        {type === 'penguin' && (<>
          <Rect width={W} height={H} fill={c("#111111")} />
          <G clipPath={`url(#${cid}-b)`}><Path d="M55.0065 51.706H0V103.412L55.0065 51.706Z" fill={c("#FFFFFF")} /></G>
          <G clipPath={`url(#${cid}-t)`}>
            <Ellipse cx={27.5} cy={-0.45} rx={27.5} ry={25.78} fill={c("#0BD4C0")} />
            <Ellipse cx={27.5} cy={51.53} rx={27.5} ry={25.78} fill={c("#FFFFFF")} />
          </G>
          <Rect x={0} y={51.2} width={W} height={1} fill={c("#FFFFFF")} />
          <Rect x={10.04} y={4.12} width={9.08} height={3.99} rx={2} fill={c("#111111")} />
          <Rect x={28.88} y={4.12} width={9.08} height={3.99} rx={2} fill={c("#111111")} />
        </>)}
        {type === 'spark' && (<>
          <Rect width={W} height={H} fill={c("#FFFFFF")} />
          <Rect y={51.706} width={W} height={51.706} fill={c("#0BD4C0")} />
          <Path d="M27.5 51.706 L47 103.412 H8 Z" fill={c("#FFFFFF")} />
          <Path d={SPARK} fill={c("#111111")} />
        </>)}
        {type === 'clover' && (<>
          <Rect width={W} height={51.706} fill={c("#0BD4C0")} />
          <Rect y={51.703} width={W} height={51.71} fill={c("#111111")} />
          <G fill={c("#0BD4C0")}>
            <Circle cx={27.82} cy={66.25} r={9.32} /><Circle cx={27.82} cy={88.87} r={9.32} />
            <Circle cx={39.23} cy={77.56} r={9.32} /><Circle cx={16.61} cy={77.56} r={9.32} />
            <Rect x={20.27} y={70} width={15.11} height={15.11} />
          </G>
          <Path d={STAR4} fill={c("#111111")} />
        </>)}
      </G>
    </Svg>
  );
}

// 넘어지는/세워지는 도미노 (한 번만 재생)
export function Domino({ type, width = 55, tilt = 0, from = 0, delay = 0, duration = 520, style, id }: {
  type: DominoType; width?: number; tilt?: number; from?: number; delay?: number; duration?: number; style?: ViewStyle; id?: string;
}) {
  const v = useRef(new Animated.Value(from)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: tilt, duration, delay, easing: tilt > from ? Easing.in(Easing.quad) : Easing.out(Easing.back(2)), useNativeDriver: false }).start();
  }, [tilt]);
  const rotate = v.interpolate({ inputRange: [-180, 180], outputRange: ['-180deg', '180deg'] });
  return (
    <Animated.View style={[{ transformOrigin: tilt >= 0 ? 'right bottom' : 'left bottom', transform: [{ rotate }] }, style]}>
      <DominoArt type={type} width={width} id={id} />
    </Animated.View>
  );
}

// 종류 → 도미노 캐릭터
export const dominoFor = (kind: string): DominoType =>
  ({ class: 'penguin', assignment: 'star', appointment: 'clover', work: 'face', chore: 'spark' } as Record<string, DominoType>)[kind] ?? 'spark';
