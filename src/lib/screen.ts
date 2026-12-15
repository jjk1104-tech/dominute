import { createContext, useContext } from 'react';
import { useWindowDimensions } from 'react-native';

// 웹 데모에서는 폰 틀(393×852) 크기를, 실제 폰에서는 화면 크기를 돌려줘요
export const FrameSize = createContext<{ width: number; height: number } | null>(null);
export function useScreenSize() {
  const win = useWindowDimensions();
  return useContext(FrameSize) ?? win;
}
