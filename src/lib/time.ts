// 날짜·시간 도우미 (모두 "2026-12-02T19:00" 같은 로컬 문자열로 다뤄요)
import { fromHours, toHours } from './chain';

export const pad = (n: number) => String(n).padStart(2, '0');
export const WD = ['일', '월', '화', '수', '목', '금', '토'];
export const WD_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTH_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// 실제 현재 시각을 앱 형식으로
export function realNow(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const dateOf = (s: string) => s.slice(0, 10);
export const timeOf = (s: string) => s.slice(11, 16);
export function info(date: string) {
  const d = new Date(toHours(date.slice(0, 10) + 'T00:00') * 3_600_000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: d.getUTCDay() };
}
export const wdKo = (date: string) => WD[info(date).wd];
export const addDays = (date: string, n: number) => fromHours(toHours(date.slice(0, 10) + 'T00:00') + n * 24).slice(0, 10);
export const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const firstWeekday = (y: number, m: number) => new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
export const dotDate = (date: string) => { const i = info(date); return `${pad(i.m)}.${pad(i.d)}`; };
export const shortWhen = (iso: string) => `${wdKo(iso)} ${timeOf(iso)}`;
export const hoursBetween = (a: string, b: string) => toHours(b) - toHours(a);
export const plusHours = (iso: string, h: number) => fromHours(toHours(iso) + h);
// 주의 월요일
export const mondayOf = (date: string) => { const w = info(date).wd; return addDays(date, w === 0 ? -6 : 1 - w); };

// 받침에 따라 을/를, 이/가, 은/는
const hasBatchim = (w: string) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; };
export const eul = (w: string) => w + (hasBatchim(w) ? '을' : '를');
export const iga = (w: string) => w + (hasBatchim(w) ? '이' : '가');
export const eun = (w: string) => w + (hasBatchim(w) ? '은' : '는');
