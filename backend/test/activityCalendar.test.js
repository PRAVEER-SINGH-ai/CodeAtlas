const test = require("node:test");
const assert = require("node:assert/strict");
const { buildActivityCalendarFromUnixSeconds } = require("../src/services/activityCalendar");

function unixSeconds(date) {
    return Math.floor(new Date(date).getTime() / 1000);
}

test("groups submissions by UTC day and calculates the active streak", () => {
    const now = new Date("2026-03-05T12:00:00Z");
    const calendar = buildActivityCalendarFromUnixSeconds([
        unixSeconds("2026-03-05T01:00:00Z"),
        unixSeconds("2026-03-05T20:00:00Z"),
        unixSeconds("2026-03-04T12:00:00Z"),
        unixSeconds("2026-03-02T12:00:00Z"),
        0,
        "invalid"
    ], now);

    assert.deepEqual(calendar.days, [
        { date: "2026-03-02", count: 1 },
        { date: "2026-03-04", count: 1 },
        { date: "2026-03-05", count: 2 }
    ]);
    assert.equal(calendar.totalActiveDays, 3);
    assert.equal(calendar.streak, 2);
});

test("counts yesterday's streak when there is no activity today", () => {
    const calendar = buildActivityCalendarFromUnixSeconds([
        unixSeconds("2026-03-04T12:00:00Z"),
        unixSeconds("2026-03-03T12:00:00Z")
    ], new Date("2026-03-05T12:00:00Z"));

    assert.equal(calendar.streak, 2);
});
