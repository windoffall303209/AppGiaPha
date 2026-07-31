import lunarJavascript from 'lunar-javascript';

import { FamilyEvent } from '../types';

const { Solar } = lunarJavascript;
const pad = (value: number) => String(value).padStart(2, '0');

export const dateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function lunarLabel(date: Date) {
  const lunar = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate()).getLunar();
  const month = Math.abs(lunar.getMonth());
  return `${lunar.getDay()}/${month}${lunar.getMonth() < 0 ? 'N' : ''}`;
}

export function buildCalendarDays(monthDate: Date) {
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return { date, currentMonth: date.getMonth() === monthDate.getMonth(), lunar: lunarLabel(date) };
  });
}

export function occursOnDate(event: FamilyEvent, date: Date) {
  if (!event.startsAt || event.cancelled) return false;
  const start = new Date(event.startsAt);
  const frequency = event.recurrence?.frequency ?? 'NONE';
  if (frequency === 'NONE') return dateKey(start) === dateKey(date);
  if (date < new Date(start.getFullYear(), start.getMonth(), start.getDate())) return false;
  if (frequency === 'WEEKLY') return start.getDay() === date.getDay();
  if (frequency === 'MONTHLY') return start.getDate() === date.getDate();
  return start.getDate() === date.getDate() && start.getMonth() === date.getMonth();
}
