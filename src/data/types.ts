// 앱에서 쓰는 데이터 모양
export type Kind = 'class' | 'assignment' | 'appointment' | 'work' | 'chore';
export type Importance = 'must' | 'flexible'; // 꼭 / 옮길 수 있음
export type Risk = 'ok' | 'tight' | 'danger'; // 괜찮아요 / 빠듯해요 / 위험해요

export interface ScheduleEvent {
  id: string;
  title: string;
  kind: Kind;
  importance: Importance;
  color?: string;
  place?: string;
  allDay?: boolean; // 생일·기념일처럼 날짜만 (계산에 안 들어가요)
  date?: string; // allDay 일정의 날짜 "2026-12-18"
  start?: string; // "2026-12-02T19:00"
  end?: string;
  deadline?: string; // 과제 마감
  estimate?: number; // 예상 시간
  progress?: number; // 이미 한 시간
  taskType?: string; // 레포트, 발표 준비 …
  done?: boolean;
}

export type GoalPeriod = 'week' | 'month' | 'vacation' | 'year';
export interface Goal {
  id: string;
  title: string;
  period: GoalPeriod;
  targetHours: number;
  doneHours: number;
  until?: string; // "2026-12-13"
}

export interface Settings {
  sleepHours: number;
  sleepThisWeek?: number;
  workCap: number;
  bufferHours: number;
  wake: string;
  bed: string;
  calendarConnected: boolean;
  semester: string; // "2026.2학기"
  alerts: { danger: boolean; tight: boolean; deadline: boolean; deadlineBefore: string; briefing: string };
}

export interface PaceRecord {
  taskType: string;
  ratio: number;
  title?: string;
  estimate?: number;
  actual?: number;
}

export interface ChainRecord {
  date: string;
  added: string;
  task: string;
  gained: number;
}
