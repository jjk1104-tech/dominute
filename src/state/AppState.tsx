// 앱 전체 상태: 일정·설정·목표 + 화면 이동 + 저장(AsyncStorage) + 데모 모드
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ChainRecord, Goal, PaceRecord, ScheduleEvent, Settings } from '../data/types';
import { DEMO_NOW, defaultSettings, demoChains, demoEvents, demoGoals, demoPace, demoSettings } from '../data/sample';
import { Alternative, applyMoves, breakdownFor, findAlternative, fromHours, Preview, previewAdd, statusOfTasks, TaskStatus, toHours } from '../lib/chain';
import { addDays, dateOf, eul, realNow, shortWhen, wdKo } from '../lib/time';

export type CalMode = 'day' | 'week' | 'month' | 'year';
export type Route =
  | { name: 'splash' }
  | { name: 'onboarding' }
  | { name: 'ttImport' } | { name: 'ttPaste' } | { name: 'ttScan' } | { name: 'ttResult' } | { name: 'ttDone' } | { name: 'ttShot' } | { name: 'ttError' } | { name: 'risks'; tab: 'danger' | 'all' | 'tight'; ym: string } | { name: 'classEdit'; id: string } | { name: 'myday'; from?: string } | { name: 'ttEdit'; idx?: number }
  | { name: 'calendar' } | { name: 'today' } | { name: 'goals' } | { name: 'settings' }
  | { name: 'setting'; key: string }
  | { name: 'day'; date: string }
  | { name: 'add'; date?: string; editId?: string }
  | { name: 'checking' } | { name: 'warning' } | { name: 'reason' } | { name: 'alternatives' } | { name: 'adjust' } | { name: 'applied' }
  | { name: 'detail'; id: string } | { name: 'done'; id: string };

export interface AltOption { id: string; title: string; desc: string; gain: number; moves: Alternative['moves']; sleepCut: number; moveNewTo?: string; recommended?: boolean }
export interface Pending { event: ScheduleEvent; preview: Preview; alt: Alternative; options: AltOption[]; replaced?: string }
export interface AppliedInfo { option: AltOption; task: ScheduleEvent; added: ScheduleEvent; before: number; after: number; needed: number; prev: { events: ScheduleEvent[]; settings: Settings } }
export interface Toast { message: string; action?: { label: string; onPress: () => void } }
export interface ParsedClass { title: string; days: number[]; from: string; to: string; place?: string; repeat?: 'weekly' | 'biweekly' | 'weeks'; weeks?: number[] }

interface Saved { events: ScheduleEvent[]; settings: Settings; goals: Goal[]; pace: PaceRecord[]; chains: ChainRecord[]; onboarded: boolean }
const KEY = 'dominute/v1';
const isDemoUrl = () => Platform.OS === 'web' && typeof window !== 'undefined' && /[?&]demo/.test(window.location.search);

let seq = Date.now() % 100000;
export const newId = () => `u${seq++}`;

function useAppValue() {
  const [demo, setDemo] = useState(isDemoUrl());
  const [ready, setReady] = useState(false);
  const [stack, setStack] = useState<Route[]>(() => {
    // 웹 데모에서 ?demo&screen=calendar 처럼 바로 원하는 화면을 열 수 있어요 (발표·확인용)
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const m = /[?&]screen=([^&]+)/.exec(window.location.search);
      if (m) { const [name, arg] = decodeURIComponent(m[1]).split(':'); const r: any = { name }; if (arg) { r.date = arg; r.id = arg; r.key = arg; } return name === 'calendar' ? [r] : [{ name: 'calendar' }, r]; }
    }
    return [{ name: 'splash' }];
  });
  const [events, setEvents] = useState<ScheduleEvent[]>(demo ? demoEvents : []);
  const [settings, setSettings] = useState<Settings>(demo ? demoSettings : defaultSettings);
  const [goals, setGoals] = useState<Goal[]>(demo ? demoGoals : []);
  const [pace, setPace] = useState<PaceRecord[]>(demo ? demoPace : []);
  const [chains, setChains] = useState<ChainRecord[]>(demo ? demoChains : []);
  const [onboarded, setOnboarded] = useState(false);
  const [calMode, setCalMode] = useState<CalMode>('month');
  const [pending, setPending] = useState<Pending>();
  const [applied, setApplied] = useState<AppliedInfo>();
  const [toast, setToast] = useState<Toast>();
  const [parsed, setParsed] = useState<ParsedClass[]>([]);
  const [tick, setTick] = useState(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // 저장된 데이터 불러오기 (데모 모드는 저장하지 않아요)
  useEffect(() => {
    if (demo) { setReady(true); return; }
    AsyncStorage.getItem(KEY).then(raw => {
      if (raw) {
        try {
          const s: Saved = JSON.parse(raw);
          setEvents(s.events ?? []); setSettings({ ...defaultSettings, ...s.settings }); setGoals(s.goals ?? []);
          setPace(s.pace ?? []); setChains(s.chains ?? []); setOnboarded(!!s.onboarded);
        } catch { /* 망가진 데이터는 무시 */ }
      }
    }).finally(() => setReady(true));
  }, [demo]);
  useEffect(() => {
    if (!ready || demo) return;
    const s: Saved = { events, settings, goals, pace, chains, onboarded };
    AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  }, [ready, demo, events, settings, goals, pace, chains, onboarded]);
  // 실제 시간은 1분마다 갱신
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 60_000); return () => clearInterval(t); }, []);
  const now = useMemo(() => (demo ? DEMO_NOW : realNow()), [demo, tick]);
  const today = dateOf(now);

  const navigate = useCallback((r: Route) => setStack(s => [...s, r]), []);
  const back = useCallback(() => setStack(s => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const reset = useCallback((r: Route | Route[]) => setStack(Array.isArray(r) ? r : [r]), []);
  const showToast = useCallback((t: Toast) => {
    setToast(t); if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(undefined), 3500);
  }, []);

  const statuses: TaskStatus[] = useMemo(() => statusOfTasks(events.filter(e => !e.done), settings, now, pace), [events, settings, now, pace]);

  const enterDemo = useCallback(() => {
    setDemo(true); setEvents(demoEvents); setSettings(demoSettings); setGoals(demoGoals); setPace(demoPace); setChains(demoChains); setOnboarded(true);
  }, []);
  const finishOnboarding = useCallback(() => { setOnboarded(true); reset({ name: 'myday' }); }, [reset]);

  // ── 일정 추가 → 미리보기 → 위험하면 경고 ──
  const buildOptions = (task: ScheduleEvent, ev: ScheduleEvent, alt: Alternative): AltOption[] => {
    const opts: AltOption[] = [];
    if (alt.found) {
      const parts = alt.moves.map(m => `${wdKo(m.from)}요일 ${eul(m.event.title)} ${wdKo(m.to)}요일로 옮기`);
      if (alt.sleepCut) parts.push(`이번 주 수면을 ${alt.sleepCut}시간 줄여요`);
      const title = parts.length ? parts.join('고 ').replace(/옮기$/, '옮겨요') : '';
      opts.push({ id: 'a1', title, desc: `${task.title} 작업 ${fmt(alt.before)}h → ${fmt(alt.after)}h`, gain: alt.after - alt.before, moves: alt.moves, sleepCut: alt.sleepCut, recommended: true });
    }
    if (ev.start && ev.end) {
      const to = fromHours(toHours(ev.start) + 24 * 7);
      const base = breakdownFor(task, events, settings, now, pace).remaining;
      const with_ = breakdownFor(task, [...events, ev], settings, now, pace).remaining;
      opts.push({ id: 'a2', title: `${eul(ev.title)} 다음 주 ${wdKo(to)}요일로 옮겨요`, desc: `${shortWhen(to)} · 같은 시간`, gain: base - with_, moves: [], sleepCut: 0, moveNewTo: to, recommended: !alt.found });
    }
    return opts;
  };
  const fmt = (h: number) => (Math.round(h * 2) / 2).toString();

  const submitEvent = useCallback((e: Omit<ScheduleEvent, 'id'>, opt?: { replaceId?: string }) => {
    const ev: ScheduleEvent = { ...e, id: newId() };
    if (ev.allDay || ev.kind === 'assignment' || !ev.start) {
      setEvents(es => [...es, ev]); back();
      showToast({ message: `${ev.title} 추가했어요` });
      return;
    }
    // 발표용 데모: 달력은 피그마처럼 '친구 약속이 들어간 상태'로 시작하고, 같은 약속을 다시 넣으면 넣기 전 기준으로 미리 보여줘요
    const dup = opt?.replaceId ? events.find(x => x.id === opt.replaceId) : demo ? events.find(x => x.title === ev.title && x.start === ev.start && x.end === ev.end) : undefined;
    const base = dup ? events.filter(x => x !== dup) : events;
    // 미리보기만 해요: 실제 일정은 '적용'이나 '그래도 추가'를 누르기 전까지 그대로예요
    const preview = previewAdd(ev, base, settings, now, pace);
    if (preview.risk !== 'danger' || !preview.main) {
      setEvents(es => [...es.filter(x => x.id !== dup?.id), ev]);
      reset([{ name: 'calendar' }, { name: 'day', date: dateOf(ev.start) }]);
      showToast(preview.risk === 'tight'
        ? { message: `빠듯해요 · ${preview.main!.task.title} 여유 ${fmt(preview.main!.remaining - preview.main!.needed)}시간` }
        : { message: `${ev.title} 추가했어요 · 괜찮아요` });
      return;
    }
    const alt = findAlternative(preview.main.task, ev, base, settings, now, pace);
    setPending({ event: ev, preview, alt, options: buildOptions(preview.main.task, ev, alt), replaced: dup?.id });
    navigate({ name: 'checking' });
  }, [events, settings, now, pace, back, reset, navigate, showToast, demo]);

  // 하루·오늘 화면 '대안 보기': 위험을 만든 마지막 일정(마감 전 옮길 수 있는 일정)을 기준으로 연쇄 경고부터 보여줘요
  const reviewDanger = useCallback((taskId: string) => {
    const st = statuses.find(x => x.task.id === taskId);
    const culprit = st ? [...events].filter(x => x.start && x.kind !== 'class' && x.kind !== 'assignment' && x.importance === 'flexible' && x.start >= now && x.start < st.task.deadline!).sort((a, b) => (a.kind === 'appointment' ? 0 : 1) - (b.kind === 'appointment' ? 0 : 1) || b.start!.localeCompare(a.start!))[0] : undefined;
    if (!culprit) { navigate({ name: 'detail', id: taskId }); return; }
    const { id, ...rest } = culprit;
    submitEvent(rest, { replaceId: id });
  }, [statuses, events, now, navigate, submitEvent]);

  const applyOption = useCallback((opt: AltOption, override?: ScheduleEvent) => {
    if (!pending) return;
    const { preview } = pending; const event = override ?? pending.event; const task = preview.main!.task;
    const prev = { events, settings };
    const cur = pending.replaced ? events.filter(x => x.id !== pending.replaced) : events;
    let next = applyMoves(cur, opt.moves);
    let added = event;
    if (opt.moveNewTo && event.start && event.end) added = { ...event, start: opt.moveNewTo, end: fromHours(toHours(opt.moveNewTo) + toHours(event.end) - toHours(event.start)) };
    next = [...next, added];
    const s2 = opt.sleepCut ? { ...settings, sleepThisWeek: (settings.sleepThisWeek ?? settings.sleepHours) - opt.sleepCut } : settings;
    const before = preview.main!.remaining;
    const after = breakdownFor(task, next, s2, now, pace).remaining;
    setEvents(next); setSettings(s2);
    setChains(c => [{ date: dateOf(now), added: event.title, task: task.title, gained: after - before }, ...c]);
    setApplied({ option: opt, task, added, before, after, needed: preview.main!.needed, prev });
    setPending(undefined);
    reset([{ name: 'calendar' }, { name: 'applied' }]);
  }, [pending, events, settings, now, pace, reset]);

  const applyCustom = useCallback((newLen: number, newDate: string) => {
    if (!pending?.event.start) return;
    const ev = pending.event; const start = `${newDate}T${ev.start!.slice(11)}`;
    const changed: ScheduleEvent = { ...ev, start, end: fromHours(toHours(start) + newLen) };
    applyOption({ id: 'custom', title: '직접 조정했어요', desc: '', gain: 0, moves: [], sleepCut: 0 }, changed);
  }, [pending, applyOption]);

  const forceAdd = useCallback(() => {
    if (!pending) return;
    setEvents(es => [...es.filter(x => x.id !== pending.replaced), pending.event]); const d = dateOf(pending.preview.main!.task.deadline!);
    setPending(undefined); reset([{ name: 'calendar' }, { name: 'day', date: d }]);
    showToast({ message: '추가했어요 · 위험한 일정이 있어요' });
  }, [pending, reset, showToast]);
  const cancelPending = useCallback(() => { setPending(undefined); reset({ name: 'calendar' }); }, [reset]);
  const undoApplied = useCallback(() => {
    if (!applied) return; setEvents(applied.prev.events); setSettings(applied.prev.settings); setChains(c => c.slice(1));
    setApplied(undefined); reset({ name: 'calendar' }); showToast({ message: '되돌렸어요' });
  }, [applied, reset, showToast]);

  const updateEvent = useCallback((e: ScheduleEvent) => setEvents(es => es.map(x => (x.id === e.id ? e : x))), []);
  const deleteEvent = useCallback((id: string) => setEvents(es => es.filter(x => x.id !== id)), []);
  const completeTask = useCallback((id: string, actual?: number) => {
    const t = events.find(e => e.id === id);
    if (t?.estimate) setPace(p => [...p, { taskType: t.taskType ?? '기타', ratio: Math.round(((actual ?? t.estimate!) / t.estimate!) * 100) / 100, title: t.title, estimate: t.estimate, actual: actual ?? t.estimate }]);
    setEvents(es => es.map(x => (x.id === id ? { ...x, done: true } : x)));
  }, [events]);

  // 시간표: 찾은 수업을 학기 동안 매주 반복으로 넣어요 (오늘부터 16주)
  const registerClasses = useCallback((list: ParsedClass[]) => {
    const add: ScheduleEvent[] = [];
    const monday = addDays(today, -((new Date(toHours(today + 'T00:00') * 3_600_000).getUTCDay() + 6) % 7));
    for (let w = 0; w < 16; w++) for (const c of list) for (const d of c.days) {
      // 반복: 매주 / 격주 / 특정 주만 (피그마 T-06a·b)
      if (c.repeat === 'biweekly' && w % 2) continue;
      if (c.repeat === 'weeks' && c.weeks && !c.weeks.includes(w + 1)) continue;
      const date = addDays(monday, w * 7 + (d + 6) % 7);
      add.push({ id: newId(), title: c.title, kind: 'class', importance: 'must', place: c.place, start: `${date}T${c.from}`, end: `${date}T${c.to}` });
    }
    setEvents(es => [...es.filter(e => e.kind !== 'class'), ...add]);
  }, [today]);

  // 이미 등록된 수업(같은 이름의 수업 일정 묶음)을 고쳐요 — 등록돼 있던 주는 그대로, 요일·시간·강의실만 바꿔요
  const updateClassSeries = useCallback((oldTitle: string, c: ParsedClass) => {
    setEvents(es => {
      const series = es.filter(e => e.kind === 'class' && e.title === oldTitle && e.start);
      const mondays = [...new Set(series.map(e => { const d = dateOf(e.start!); return addDays(d, -((new Date(toHours(d + 'T00:00') * 3_600_000).getUTCDay() + 6) % 7)); }))];
      const add: ScheduleEvent[] = [];
      for (const mon of mondays) for (const d of c.days) {
        const date = addDays(mon, (d + 6) % 7);
        add.push({ id: newId(), title: c.title, kind: 'class', importance: 'must', place: c.place, start: `${date}T${c.from}`, end: `${date}T${c.to}` });
      }
      return [...es.filter(e => !series.includes(e)), ...add];
    });
  }, []);

  return {
    updateClassSeries,
    ready, demo, enterDemo, now, today, reviewDanger, route: stack[stack.length - 1], canGoBack: stack.length > 1,
    navigate, back, reset, events, settings, setSettings, goals, setGoals, pace, setPace, chains, onboarded, finishOnboarding, setOnboarded,
    statuses, calMode, setCalMode, pending, applied, toast, showToast, parsed, setParsed,
    submitEvent, applyOption, applyCustom, forceAdd, cancelPending, undoApplied, updateEvent, deleteEvent, completeTask, registerClasses, setEvents,
  };
}

export type AppValue = ReturnType<typeof useAppValue>;
const Ctx = createContext<AppValue | null>(null);
export function AppProvider({ children }: { children: React.ReactNode }) { const v = useAppValue(); return <Ctx.Provider value={v}>{children}</Ctx.Provider>; }
export function useApp() { const v = useContext(Ctx); if (!v) throw new Error('AppProvider 밖'); return v; }
