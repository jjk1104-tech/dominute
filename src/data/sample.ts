// 발표·웹 데모용 예시 데이터 (데모 모드에서만 사용해요)
// "지금"을 2026-12-02(수) 14:00으로 고정해서, 언제 열어도 같은 이야기가 나와요.
import type { ChainRecord, Goal, PaceRecord, ScheduleEvent, Settings } from './types';

export const DEMO_NOW = '2026-12-02T14:00';

export const defaultSettings: Settings = {
  sleepHours: 7,
  workCap: 6,
  bufferHours: 3,
  wake: '08:00',
  bed: '01:00',
  calendarConnected: false,
  semester: '2026.2학기',
  alerts: { danger: true, tight: true, deadline: true, deadlineBefore: '하루 전', briefing: '08:30' },
};

export const demoSettings: Settings = { ...defaultSettings, calendarConnected: true };

export const demoEvents: ScheduleEvent[] = [
  // 수 12/2
  { id: 'c1', title: '타이포그래피', kind: 'class', importance: 'must', place: 'A301', start: '2026-12-02T09:00', end: '2026-12-02T11:00' },
  { id: 'c2', title: 'UX 리서치', kind: 'class', importance: 'must', place: 'C110', start: '2026-12-02T15:00', end: '2026-12-02T17:00' },
  // 목 12/3
  { id: 'c6', title: '편집디자인', kind: 'class', importance: 'must', place: 'B204', start: '2026-12-03T09:00', end: '2026-12-03T12:00' },
  { id: 'e1', title: '장보기', kind: 'chore', importance: 'flexible', color: '#D6D4CD', start: '2026-12-03T13:00', end: '2026-12-03T15:00' },
  { id: 'e2', title: '카페 알바', kind: 'work', importance: 'must', color: '#111111', start: '2026-12-03T18:00', end: '2026-12-03T22:00' },
  // 금 12/4
  { id: 'c3', title: '타이포그래피', kind: 'class', importance: 'must', place: 'A301', start: '2026-12-04T09:30', end: '2026-12-04T12:30' },
  { id: 'c7', title: '디자인 세미나', kind: 'class', importance: 'must', place: '인문관 105', start: '2026-12-04T13:00', end: '2026-12-04T16:00' },
  { id: 'e3', title: '동아리 회의', kind: 'appointment', importance: 'flexible', color: '#0BD4C0', start: '2026-12-04T19:00', end: '2026-12-04T21:00' },
  // 과제
  // 피그마 달력1 상태: 수요일 친구 약속이 이미 들어가 있어서 금요일 레포트가 위험(-3h)
  { id: 'p0', title: '친구 약속', kind: 'appointment', importance: 'flexible', start: '2026-12-02T19:00', end: '2026-12-02T22:00' },
  { id: 'a0', title: 'UX 리서치 발표 준비', kind: 'assignment', importance: 'must', taskType: '발표 준비', deadline: '2026-12-03T23:00', estimate: 6, progress: 0 },
  { id: 'a1', title: '디자인사 레포트', kind: 'assignment', importance: 'must', taskType: '레포트', deadline: '2026-12-04T18:00', estimate: 4.5, progress: 0 },
  { id: 'a2', title: '편집디자인 포트폴리오', kind: 'assignment', importance: 'must', taskType: '포트폴리오', deadline: '2026-12-12T18:00', estimate: 10, progress: 0 },
  { id: 'a3', title: '타이포 기말 과제', kind: 'assignment', importance: 'must', taskType: '레포트', deadline: '2026-12-10T18:00', estimate: 34, progress: 0 },
  // 다음 주 이후
  { id: 'c4', title: '타이포그래피', kind: 'class', importance: 'must', place: 'A301', start: '2026-12-09T09:00', end: '2026-12-09T11:00' },
  { id: 'c5', title: '타이포그래피', kind: 'class', importance: 'must', place: 'A301', start: '2026-12-11T10:30', end: '2026-12-11T12:30' },
  { id: 'e4', title: '카페 알바', kind: 'work', importance: 'must', color: '#111111', start: '2026-12-10T18:00', end: '2026-12-10T22:00' },
  { id: 'd1', title: '엄마 생일', kind: 'chore', importance: 'flexible', allDay: true, date: '2026-12-18', color: '#0BD4C0' },
];

export const demoGoals: Goal[] = [
  { id: 'g1', title: '토익 공부', period: 'week', targetHours: 5, doneHours: 3, until: '2026-12-06' },
  { id: 'g2', title: '운동', period: 'week', targetHours: 3, doneHours: 2, until: '2026-12-06' },
  { id: 'g3', title: '포트폴리오', period: 'vacation', targetHours: 40, doneHours: 0, until: '2027-02-27' },
];

export const demoPace: PaceRecord[] = [
  { taskType: '레포트', ratio: 1.25, title: '디자인사 중간 레포트', estimate: 4, actual: 5 },
  { taskType: '레포트', ratio: 1.38, title: '문화사 레포트', estimate: 4, actual: 5.5 },
  { taskType: '레포트', ratio: 1.17, title: '글쓰기 과제', estimate: 3, actual: 3.5 },
  { taskType: '발표 준비', ratio: 1.0 },
];

export const demoChains: ChainRecord[] = [
  { date: '2026-11-27', added: '동아리 회의', task: 'UX 발표 준비', gained: 3 },
  { date: '2026-11-20', added: '알바 대타', task: '타이포 과제', gained: 2 },
];

// 일정 추가 화면의 데모 기본값 (기획 시나리오: 수요일 19시 친구 약속)
export const demoAddPreset = { title: '친구 약속', kind: 'appointment' as const, date: '2026-12-02', from: '19:00', to: '22:00' };
