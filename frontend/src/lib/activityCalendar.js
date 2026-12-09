export const ACTIVITY_PLATFORMS = ["leetcode", "codeforces", "atcoder"];

export function combineActivityCalendars(accounts, syncedCalendars = {}, now) {
  const countsByDate = new Map();
  let hasCalendar = false;

  for (const account of accounts) {
    if (!ACTIVITY_PLATFORMS.includes(account.platform)) continue;
    const calendar = syncedCalendars[account._id] || account.currentStats?.activityCalendar;
    if (!calendar || !Array.isArray(calendar.days)) continue;
    hasCalendar = true;

    for (const day of calendar.days) {
      if (!day?.date) continue;
      countsByDate.set(day.date, (countsByDate.get(day.date) || 0) + (Number(day.count) || 0));
    }
  }

  if (!hasCalendar) return null;

  const days = [...countsByDate.entries()]
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const activeDates = new Set(days.filter(day => day.count > 0).map(day => day.date));
  let cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (!activeDates.has(cursor.toISOString().slice(0, 10))) {
    cursor = new Date(cursor.getTime() - 86400000);
  }

  let streak = 0;
  while (activeDates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 86400000);
  }

  return {
    days,
    totalActiveDays: activeDates.size,
    streak
  };
}
