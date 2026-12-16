// 폰 화면 맨 위에 그리는 자리 (시트 등) — 스크롤·변형 안쪽에 있어도 화면 전체(아래 버튼까지)를 덮어요
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

type Reg = (key: string, node: React.ReactNode | null) => void;
const Ctx = createContext<Reg | null>(null);
let seq = 0;

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [nodes, setNodes] = useState<Record<string, React.ReactNode>>({});
  const reg = useRef<Reg>((key, node) => setNodes(n => { const c = { ...n }; if (node == null) delete c[key]; else c[key] = node; return c; })).current;
  return (
    <Ctx.Provider value={reg}>
      {children}
      {Object.keys(nodes).length ? <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 1000 }]}>{Object.entries(nodes).map(([k, n]) => <React.Fragment key={k}>{n}</React.Fragment>)}</View> : null}
    </Ctx.Provider>
  );
}

export function Portal({ children }: { children: React.ReactNode }) {
  const reg = useContext(Ctx);
  const key = useRef(`p${++seq}`).current;
  useEffect(() => { reg?.(key, children); });
  useEffect(() => () => reg?.(key, null), []);
  if (!reg) return <>{children}</>;
  return null;
}
