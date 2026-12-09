import { useEffect, useMemo, useState } from "react";
import api from "../lib/api";

function makeDemoHistory(account) {
  const rating = Number(account.currentStats?.rating);
  if (!Number.isFinite(rating) || rating <= 0) return [];

  return [0.72, 0.79, 0.86, 0.93, 1].map((factor, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (4 - index));
    const value = Math.round(rating * factor);
    return {
      date: date.toISOString(),
      rating: value,
      newRating: value,
      oldRating: null,
      rank: null,
      contestName: `Sample contest ${index + 1}`
    };
  });
}

export default function usePlatformRatingHistories(accounts, demoMode) {
  const [loaded, setLoaded] = useState({ key: "", histories: {} });
  const key = `${demoMode ? "demo" : "live"}:${accounts
    .map(account => `${account._id}:${account.lastSyncedAt || ""}`)
    .join("|")}`;
  const demoHistories = useMemo(() => Object.fromEntries(
    accounts.map(account => [
      account._id,
      { points: makeDemoHistory(account), loading: false }
    ])
  ), [accounts]);
  const pendingHistories = Object.fromEntries(
    accounts.map(account => [account._id, { points: [], loading: true }])
  );
  const histories = !accounts.length
    ? {}
    : demoMode
      ? demoHistories
      : loaded.key === key
        ? loaded.histories
        : pendingHistories;

  useEffect(() => {
    if (!accounts.length || demoMode) return undefined;
    let active = true;

    async function load() {
      const results = await Promise.allSettled(
        accounts.map(account => api.get(`/analytics/contest-history/${account._id}`))
      );

      if (!active) return;

      const next = {};
      results.forEach((result, index) => {
        const account = accounts[index];
        if (result.status !== "fulfilled") {
          next[account._id] = {
            points: [],
            loading: false,
            error: result.reason?.response?.data?.message || "Could not load rating history."
          };
          return;
        }

        const points = (result.value.data.history || [])
          .filter(item => item.newRating != null)
          .map(item => ({
            date: item.date,
            rating: Number(item.newRating),
            newRating: Number(item.newRating),
            oldRating: item.oldRating,
            rank: item.rank,
            contestName: item.contestName
          }))
          .filter(item => item.date && Number.isFinite(item.rating))
          .sort((a, b) => new Date(a.date) - new Date(b.date));

        next[account._id] = { points, loading: false };
      });

      setLoaded({ key, histories: next });
    }

    load();
    return () => { active = false; };
  }, [accounts, demoMode, key]);

  return histories;
}
