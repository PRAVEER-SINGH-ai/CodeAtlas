import test from "node:test";
import assert from "node:assert/strict";
import { combineActivityCalendars } from "../src/lib/activityCalendar.js";

test("combines counts across supported platforms and calculates the shared streak", () => {
  const accounts = [
    {
      _id: "cf",
      platform: "codeforces",
      currentStats: {
        activityCalendar: {
          days: [
            { date: "2026-03-04", count: 2 },
            { date: "2026-03-05", count: 1 }
          ]
        }
      }
    },
    {
      _id: "lc",
      platform: "leetcode",
      currentStats: {
        activityCalendar: {
          days: [
            { date: "2026-03-04", count: 3 },
            { date: "2026-03-05", count: 4 }
          ]
        }
      }
    },
    {
      _id: "cc",
      platform: "codechef",
      currentStats: { activityCalendar: { days: [{ date: "2026-03-05", count: 50 }] } }
    }
  ];

  const calendar = combineActivityCalendars(accounts, {}, new Date("2026-03-05T12:00:00Z"));

  assert.deepEqual(calendar.days, [
    { date: "2026-03-04", count: 5 },
    { date: "2026-03-05", count: 5 }
  ]);
  assert.equal(calendar.totalActiveDays, 2);
  assert.equal(calendar.streak, 2);
});

test("uses a freshly synced calendar to replace an account's stale counts", () => {
  const accounts = [{
    _id: "cf",
    platform: "codeforces",
    currentStats: { activityCalendar: { days: [{ date: "2026-03-05", count: 1 }] } }
  }];

  const calendar = combineActivityCalendars(accounts, {
    cf: { days: [{ date: "2026-03-05", count: 4 }] }
  }, new Date("2026-03-05T12:00:00Z"));

  assert.equal(calendar.days[0].count, 4);
});

test("returns no calendar until a supported platform has one", () => {
  assert.equal(combineActivityCalendars([
    { _id: "cc", platform: "codechef", currentStats: {} }
  ]), null);
});
