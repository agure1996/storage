/** Practice rhythm from answer times: days in a row, and answers per day for the last 7 days. */

function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export interface Rhythm {
  /** Days in a row with at least one answer, ending today (or yesterday, if today has none yet). */
  streak: number;
  practisedToday: boolean;
  answersToday: number;
  /** Oldest first: the last 7 days including today. */
  week: { label: string; answers: number; isToday: boolean }[];
}

export function computeRhythm(answerTimes: string[], now: Date): Rhythm {
  const perDay = new Map<string, number>();
  for (const time of answerTimes) {
    const key = dayKey(new Date(time));
    perDay.set(key, (perDay.get(key) ?? 0) + 1);
  }

  const today = dayKey(now);
  const practisedToday = (perDay.get(today) ?? 0) > 0;
  let cursor = practisedToday ? now : addDays(now, -1);
  let streak = 0;
  while ((perDay.get(dayKey(cursor)) ?? 0) > 0) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  const labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(now, i - 6);
    return { label: labels[day.getDay()] ?? '', answers: perDay.get(dayKey(day)) ?? 0, isToday: i === 6 };
  });

  return { streak, practisedToday, answersToday: perDay.get(today) ?? 0, week };
}
