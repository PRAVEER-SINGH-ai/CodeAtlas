function buildActivityCalendarFromUnixSeconds(timestamps, now = new Date()) {
    const countsByDate = new Map();

    for (const timestamp of timestamps) {
        const seconds = Number(timestamp);
        if (!Number.isFinite(seconds) || seconds <= 0) continue;

        const date = new Date(seconds * 1000);
        if (Number.isNaN(date.getTime())) continue;

        const key = date.toISOString().slice(0, 10);
        countsByDate.set(key, (countsByDate.get(key) || 0) + 1);
    }

    const days = [...countsByDate.entries()]
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));
    const activeDates = new Set(days.map(day => day.date));

    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    let cursor = activeDates.has(today.toISOString().slice(0, 10))
        ? today
        : new Date(today.getTime() - 86400000);
    let streak = 0;

    while (activeDates.has(cursor.toISOString().slice(0, 10))) {
        streak += 1;
        cursor = new Date(cursor.getTime() - 86400000);
    }

    return {
        streak,
        totalActiveDays: days.length,
        days
    };
}

module.exports = { buildActivityCalendarFromUnixSeconds };
