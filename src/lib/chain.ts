// 연쇄 계산 엔진 — 기획안 5장 "연쇄 경고 규칙"을 그대로 코드로 옮긴 파일이에요.
// AI 없이 정해진 규칙으로만 계산해서, 같은 상황이면 항상 같은 결과가 나와요.
import type { PaceRecord, Risk, ScheduleEvent, Settings } from '../data/types';

// ───────── 시간 도우미 ─────────
// "2026-12-02T19:00" 같은 문자열을 '시간' 단위 숫자로 바꿔요. (시간대 영향 없이 계산하려고 UTC 기준)
export function toHours(s: string): number {
  const [d, t = '00:00'] = s.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [hh, mm] = t.split(':').map(Number);
  return Date.UTC(y, m - 1, day, hh, mm) / 3_600_000;
}
export function fromHours(h: number): string {
  const d = new Date(h * 3_600_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}
const overlap = (a1: number, a2: number, b1: number, b2: number) => Math.max(0, Math.min(a2, b2) - Math.max(a1, b1));
export const dateOf = (s: string) => s.slice(0, 10);
const dayStart = (h: number) => Math.floor(h / 24) * 24;

// ───────── 내 속도 (기획안 4-7) ─────────
// 같은 종류의 기록이 3건 이상 쌓이면 평균 비율을 쓰고, 그전에는 1.0배예요.
export function paceFor(taskType: string | undefined, records: PaceRecord[]): number {
  const rs = records.filter(r => r.taskType === taskType);
  if (rs.length < 3) return 1;
  const avg = rs.reduce((s, r) => s + r.ratio, 0) / rs.length;
  return Math.round(avg * 10) / 10;
}

// 필요한 시간 = 입력한 예상 시간 × 내 속도 − 이미 한 시간 (기획안 5-2)
export function neededHours(a: ScheduleEvent, records: PaceRecord[]): number {
  const total = (a.estimate ?? 0) * paceFor(a.taskType, records);
  return Math.max(0, Math.round((total - (a.progress ?? 0)) * 10) / 10);
}

// ───────── 남은 시간 계산 (기획안 5-1, 5-2) ─────────
export interface Breakdown {
  total: number; // 지금부터 마감까지
  sleep: number;
  buffer: number;
  classes: number;
  work: number;
  appointments: number;
  chores: number;
  otherTasks: number; // 마감이 더 빠른 다른 과제에 먼저 배정된 시간
  remaining: number; // 실제로 쓸 수 있는 시간
}

export function breakdownFor(
  a: ScheduleEvent,
  events: ScheduleEvent[],
  settings: Settings,
  now: string,
  records: PaceRecord[],
): Breakdown {
  const start = toHours(now);
  const end = toHours(a.deadline!);
  const total = Math.max(0, end - start);
  const sleepLen = settings.sleepThisWeek ?? settings.sleepHours;
  const bedHour = Number(settings.bed.split(':')[0]); // 01:00 → 1

  let sleep = 0;
  let buffer = 0;
  let days = 0;
  for (let d = dayStart(start); d < end; d += 24) {
    // 그날 새벽 bed시부터 sleepLen시간 동안 잠
    sleep += overlap(start, end, d + bedHour, d + bedHour + sleepLen);
    if (overlap(start, end, d, d + 24) > 0) {
      buffer += settings.bufferHours;
      days += 1;
    }
  }

  const sum = { class: 0, work: 0, appointment: 0, chore: 0 } as Record<string, number>;
  for (const e of events) {
    if (e.kind === 'assignment' || !e.start || !e.end) continue;
    sum[e.kind] += overlap(start, end, toHours(e.start), toHours(e.end));
  }

  // 마감이 빠른 과제부터 시간을 배정해요. 마감이 같으면 "꼭"이 먼저예요.
  let otherTasks = 0;
  for (const b of events) {
    if (b.kind !== 'assignment' || b.id === a.id || !b.deadline) continue;
    const bEnd = toHours(b.deadline);
    if (bEnd <= start) continue;
    const earlier = bEnd < end || (bEnd === end && b.importance === 'must' && a.importance !== 'must');
    if (earlier) otherTasks += neededHours(b, records);
  }

  const free = total - sleep - buffer - sum.class - sum.work - sum.appointment - sum.chore - otherTasks;
  const remaining = Math.max(0, Math.min(free, days * settings.workCap));
  const r1 = (n: number) => Math.round(n * 10) / 10;
  return {
    total: r1(total), sleep: r1(sleep), buffer: r1(buffer),
    classes: r1(sum.class), work: r1(sum.work), appointments: r1(sum.appointment), chores: r1(sum.chore),
    otherTasks: r1(otherTasks), remaining: r1(remaining),
  };
}

// ───────── 위험도 (기획안 5-3) ─────────
export function riskOf(remaining: number, needed: number): Risk {
  if (needed <= 0) return 'ok';
  const ratio = remaining / needed;
  if (ratio >= 1.5) return 'ok';
  if (ratio >= 1) return 'tight';
  return 'danger';
}

export interface TaskStatus {
  task: ScheduleEvent;
  needed: number;
  remaining: number;
  risk: Risk;
  breakdown: Breakdown;
}

export function statusOfTasks(events: ScheduleEvent[], settings: Settings, now: string, records: PaceRecord[]): TaskStatus[] {
  return events
    .filter(e => e.kind === 'assignment' && e.deadline && toHours(e.deadline) > toHours(now))
    .map(task => {
      const breakdown = breakdownFor(task, events, settings, now, records);
      const needed = neededHours(task, records);
      return { task, needed, remaining: breakdown.remaining, risk: riskOf(breakdown.remaining, needed), breakdown };
    })
    .sort((x, y) => toHours(x.task.deadline!) - toHours(y.task.deadline!));
}

const rank: Record<Risk, number> = { ok: 0, tight: 1, danger: 2 };
export const worse = (a: Risk, b: Risk) => (rank[a] >= rank[b] ? a : b);

// ───────── 일정을 넣기 전 미리보기 (기획안 4-3) ─────────
export interface Preview {
  risk: Risk; // 이 일정을 넣었을 때 가장 나쁜 위험도
  main?: TaskStatus; // 가장 크게 영향을 받는 과제
  before?: TaskStatus;
  affected: ScheduleEvent[]; // 밀리는 일정 (새 일정 이후 ~ 마감 사이)
}

export function previewAdd(newEvent: ScheduleEvent, events: ScheduleEvent[], settings: Settings, now: string, records: PaceRecord[]): Preview {
  const before = statusOfTasks(events, settings, now, records);
  const after = statusOfTasks([...events, newEvent], settings, now, records);
  // 남은 시간이 줄어든 과제 중 가장 위험한 것을 고르고, 같으면 더 많이 부족한 것
  let main: TaskStatus | undefined;
  for (const s of after) {
    const b = before.find(x => x.task.id === s.task.id);
    if (!b || s.remaining >= b.remaining) continue;
    if (!main || rank[s.risk] > rank[main.risk] || (s.risk === main.risk && s.remaining - s.needed < main.remaining - main.needed)) main = s;
  }
  if (!main) return { risk: 'ok', affected: [] };
  const b = before.find(x => x.task.id === main!.task.id);
  const from = toHours(newEvent.start ?? now);
  const to = toHours(main.task.deadline!);
  const affected = events
    .filter(e => e.kind !== 'assignment' && e.start && toHours(e.start) > from && toHours(e.start) < to)
    .sort((x, y) => toHours(x.start!) - toHours(y.start!));
  return { risk: main.risk, main, before: b, affected: [...affected, main.task] };
}

// ───────── 대안 찾기 (기획안 5-4) ─────────
export interface Move {
  event: ScheduleEvent;
  from: string;
  to: string; // 새 시작 시각
}
export interface Alternative {
  found: boolean;
  moves: Move[];
  sleepCut: number; // 잠을 줄이는 시간 (일정 이동으로 모자랄 때만, 마지막 수단)
  before: number; // 대안 적용 전 남은 시간
  after: number; // 적용 후 남은 시간
  needed: number;
  riskAfter: Risk;
  suggestion?: string; // 대안이 없을 때: 새 일정의 다른 날짜 제안
}

const ORDER: Record<string, number> = { chore: 0, appointment: 2 }; // 사소한 일 → (목표) → 약속

export function findAlternative(
  task: ScheduleEvent,
  newEvent: ScheduleEvent,
  events: ScheduleEvent[],
  settings: Settings,
  now: string,
  records: PaceRecord[],
): Alternative {
  const all = [...events, newEvent];
  const needed = neededHours(task, records);
  const calc = (list: ScheduleEvent[], s: Settings) => breakdownFor(task, list, s, now, records).remaining;
  const before = calc(all, settings);

  // 1. 마감 전에 있는 일정 중 옮길 수 있는 것만 (강의·알바·"꼭"·방금 넣은 일정 제외)
  const start = toHours(now);
  const end = toHours(task.deadline!);
  const candidates = events
    .filter(e => e.importance === 'flexible' && (e.kind === 'chore' || e.kind === 'appointment') && e.start && e.end)
    .filter(e => toHours(e.start!) >= start && toHours(e.start!) < end)
    .sort((x, y) => ORDER[x.kind] - ORDER[y.kind] || toHours(x.start!) - toHours(y.start!));

  // 2~3. 가벼운 일정부터 마감 이후 같은 시각(다음 날들)으로 옮겨 보며 다시 계산
  const tryReach = (target: number) => {
    let list = [...all];
    const moves: Move[] = [];
    for (const c of candidates) {
      if (calc(list, settings) >= target) break;
      const len = toHours(c.end!) - toHours(c.start!);
      const startHour = toHours(c.start!) % 24;
      let newStart = dayStart(end) + 24 + startHour; // 마감 다음 날
      // 사소한 일은 토요일, 약속은 일요일처럼 하루씩 띄워서 겹치지 않게
      newStart += moves.length * 24;
      const moved = { ...c, start: fromHours(newStart), end: fromHours(newStart + len) };
      list = list.map(e => (e.id === c.id ? moved : e));
      moves.push({ event: c, from: c.start!, to: moved.start! });
    }
    return { moves, after: calc(list, settings) };
  };

  // "괜찮아요"(1.5배)까지 채울 수 있으면 그 조합, 안 되면 필요한 만큼(1배)만
  let best = tryReach(needed * 1.5);
  if (best.after < needed * 1.5) best = tryReach(needed);
  if (best.after >= needed) {
    return { found: true, moves: best.moves, sleepCut: 0, before, after: best.after, needed, riskAfter: riskOf(best.after, needed) };
  }

  // 4-1. 일정만으로 모자라면, 마지막 수단으로 이번 주만 잠을 1시간씩 줄여 봐요 (하한 4시간)
  const sleepNow = settings.sleepThisWeek ?? settings.sleepHours;
  for (let cut = 1; sleepNow - cut >= 4 && cut <= 2; cut++) {
    const s2 = { ...settings, sleepThisWeek: sleepNow - cut };
    const list = best.moves.reduce(
      (acc, m) => acc.map(e => (e.id === m.event.id ? { ...e, start: m.to, end: fromHours(toHours(m.to) + toHours(m.event.end!) - toHours(m.event.start!)) } : e)),
      all,
    );
    const after = calc(list, s2);
    if (after >= needed) {
      return { found: true, moves: best.moves, sleepCut: cut, before, after, needed, riskAfter: riskOf(after, needed) };
    }
  }

  // 4-2. 그래도 안 되면 솔직하게 알리고, 새 일정을 마감 뒤로 옮기는 날짜를 제안해요
  const nextWeek = fromHours(toHours(newEvent.start!) + 24 * 6);
  return { found: false, moves: [], sleepCut: 0, before, after: before, needed, riskAfter: riskOf(before, needed), suggestion: nextWeek };
}

// 대안을 실제 일정 목록에 반영
export function applyMoves(events: ScheduleEvent[], moves: Move[]): ScheduleEvent[] {
  return events.map(e => {
    const m = moves.find(x => x.event.id === e.id);
    if (!m || !e.start || !e.end) return e;
    const len = toHours(e.end) - toHours(e.start);
    return { ...e, start: m.to, end: fromHours(toHours(m.to) + len) };
  });
}

// ───────── 달력용: 날짜별 위험도 ─────────
// 마감일 칸에 그 과제의 위험도를 표시해요. (괜찮아요는 표시하지 않아요)
export function riskByDate(statuses: TaskStatus[]): Record<string, Risk> {
  const map: Record<string, Risk> = {};
  for (const s of statuses) {
    const d = dateOf(s.task.deadline!);
    if (s.risk !== 'ok') map[d] = map[d] ? worse(map[d], s.risk) : s.risk;
  }
  return map;
}

// 화면에 보여줄 시간: 0.5시간 단위로 반올림 (예: 5.85 → 6, 2.9 → 3)
export const fmtH = (h: number) => {
  const r = Math.round(h * 2) / 2;
  return Number.isInteger(r) ? `${r}` : r.toFixed(1);
};

// ───────── 개인 목표 (기획안 4-9) ─────────
// 이번 주 일요일 밤까지 과제에 쓰고 남는 시간이 목표에 모자라면 "빠듯해요"
export function weekFreeHours(events: ScheduleEvent[], settings: Settings, now: string, records: PaceRecord[]): number {
  const n = toHours(now);
  const weekday = new Date(n * 3_600_000).getUTCDay(); // 0=일
  const sundayEnd = dayStart(n) + (7 - weekday) * 24; // 다음 월요일 0시
  const fake: ScheduleEvent = { id: '__week', title: '', kind: 'assignment', importance: 'flexible', deadline: fromHours(sundayEnd), estimate: 0 };
  const b = breakdownFor(fake, events, settings, now, records);
  return b.remaining;
}
