import { createContext, useContext } from 'react';
import { useWindowDimensions } from 'react-native';

// 웹 데모에서는 폰 틀(393×852) 크기를, 실제 폰에서는 화면 크기를 돌려줘요
export const FrameSize = createContext<{ width: number; height: number } | null>(null);
// 웹에서 폰 화면을 CSS zoom 으로 키우거나 줄였을 때의 배율. 손가락 이동 거리(화면 px)를 피그마 px 로 바꿀 때 나눠요.
export const frameZoom = { z: 1 };
export const gz = (v: number) => v / (frameZoom.z || 1);
export function useScreenSize() {
  const win = useWindowDimensions();
  return useContext(FrameSize) ?? win;
}

// 발표·확인용 주소 표시 (웹 데모): 예) ?demo&screen=today&emptyday · ?demo&screen=today&noalt
export function urlFlag(name: string): boolean {
  try { return typeof location !== 'undefined' && new RegExp(`[?&]${name}(=|&|$)`).test(location.search); } catch { return false; }
}
