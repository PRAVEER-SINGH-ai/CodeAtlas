import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
  XAxis, YAxis, CartesianGrid, BarChart, Bar
} from "recharts";
import {
  Activity, Target, Trophy, Brain, Gauge, Flame, Plus,
  Trash2, ExternalLink, RefreshCw, CalendarDays, Zap,
  CheckCircle2, AlertCircle, Code2, ListChecks
} from "lucide-react";
import api from "../lib/api";
import { ACTIVITY_PLATFORMS, combineActivityCalendars } from "../lib/activityCalendar";
import { RatingComparisonChart } from "./PlatformRatingComparison";
import usePlatformRatingHistories from "./usePlatformRatingHistories";

const COLORS = ["#38BDF8", "#F97316", "#A78BFA", "#34D399", "#F43F5E", "#FACC15"];
const METRICS = [
  ["problemsSolved", "Total problems solved"],
  ["easyProblemsSolved", "Easy problems solved"],
  ["mediumProblemsSolved", "Medium problems solved"],
  ["hardProblemsSolved", "Hard problems solved"],
  ["rating", "Contest rating"],
  ["contestsParticipated", "Contests attended"]
];

const panel = "rounded-2xl border border-slate-700/70 bg-[#101827]/95 p-5 shadow-[0_12px_40px_rgba(0,0,0,.22)]";
const muted = "text-slate-400";
const heading = "text-slate-100 font-bold";
const number = "font-mono font-bold tracking-tight text-slate-50";
const PLATFORM_LABELS = {
  codeforces: "Codeforces",
  leetcode: "LeetCode",
  codechef: "CodeChef",
  atcoder: "AtCoder",
  geeksforgeeks: "GeeksforGeeks"
};

function platformLabel(platform) {
  if (platform === "all") return "All platforms";
  return PLATFORM_LABELS[platform] || platform.charAt(0).toUpperCase() + platform.slice(1);
}

function Empty({ icon: Icon = Activity, title, detail }) {
  return <div className={`${panel} py-14 text-center`}>
    <Icon size={34} className="mx-auto text-slate-500" />
    <h3 className="mt-4 text-lg font-bold text-slate-100">{title}</h3>
    <p className="mx-auto mt-2 max-w-lg text-sm text-slate-400">{detail}</p>
  </div>;
}

function Metric({ label, value, accent = "text-sky-300", hint }) {
  return <div className="rounded-xl border border-slate-700/70 bg-[#151F30] p-4">
    <p className="text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">{label}</p>
    <p className={`mt-2 font-mono text-2xl font-bold ${accent}`}>
      {typeof value === "number" ? value.toLocaleString("en-IN") : value ?? "—"}
    </p>
    {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
  </div>;
}

function PlatformActivity({
  account,
  stats = account.currentStats || {},
  selectedPlatform = account.platform
}) {
  const metrics = [
    ["Problems solved", stats.problemsSolved],
    ["Submissions", stats.totalSubmissions],
    ["Accepted submissions", stats.acceptedSubmissions]
  ];

  return <div className={panel}>
    <div>
      <h3 className={heading}>Submission activity</h3>
      <p className={`mt-1 text-xs ${muted}`}>
        {selectedPlatform === "all"
          ? "Combined activity totals from the selected platform profiles."
          : `Activity totals reported by ${platformLabel(account.platform)} for @${account.handle}.`}
      </p>
    </div>
    <div className="mt-5 grid gap-3 sm:grid-cols-3">
      {metrics.map(([label, value]) => (
        <Metric key={label} label={label} value={value} />
      ))}
    </div>
    <p className="mt-4 text-xs text-slate-500">
      {selectedPlatform === "all"
        ? "No connected profile currently provides daily submission history."
        : "Daily activity history is not available from this platform profile."}
    </p>
  </div>;
}

function Heatmap({ account, accounts = [], calendar, combined = false, demoMode, onAccountUpdated }) {
  const activityAccounts = useMemo(
    () => (combined ? accounts : [account].filter(Boolean))
      .filter(item => ACTIVITY_PLATFORMS.includes(item.platform)),
    [account, accounts, combined]
  );
  const accountsKey = activityAccounts.map(item => item._id).join("|");
  const [syncedCalendars, setSyncedCalendars] = useState({});
  const [today] = useState(() => new Date());
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const autoSyncedRef = useRef(new Set());

  const activeCalendar = combined
    ? combineActivityCalendars(activityAccounts, syncedCalendars, today)
    : syncedCalendars[account?._id] || calendar;

  const syncHeatmap = useCallback(async (force = false, selectedAccounts = null) => {
    if (demoMode) return;
    const targets = selectedAccounts || activityAccounts.filter(item =>
      item._id && (
        force ||
        !Array.isArray(item.currentStats?.activityCalendar?.days) ||
        !item.currentStats.activityCalendar.days.length
      )
    );
    if (!targets.length) return;

    setSyncing(true);
    setSyncError("");
    const errors = await Promise.all(targets.map(async item => {
      try {
        const { data } = await api.post(`/sync/${item._id}`);
        const profile = data?.profile;
        const nextCalendar = profile?.stats?.activityCalendar;
        if (!nextCalendar || !Array.isArray(nextCalendar.days)) {
          throw new Error(`${item.platform} did not return submission calendar data.`);
        }
        setSyncedCalendars(previous => ({ ...previous, [item._id]: nextCalendar }));
        onAccountUpdated?.(item._id, profile);
        return null;
      } catch (err) {
        return err.response?.data?.message || err.message || "Could not sync the submission calendar.";
      }
    }));
    setSyncError(errors.filter(Boolean).join(" "));
    setSyncing(false);
  }, [activityAccounts, demoMode, onAccountUpdated]);

  useEffect(() => {
    if (demoMode) return;
    const missingCalendars = activityAccounts.filter(item =>
      item._id &&
      (!Array.isArray(item.currentStats?.activityCalendar?.days) ||
        !item.currentStats.activityCalendar.days.length) &&
      !autoSyncedRef.current.has(item._id)
    );
    if (!missingCalendars.length) return;

    missingCalendars.forEach(item => autoSyncedRef.current.add(item._id));
    syncHeatmap(false, missingCalendars);
  }, [accountsKey, activityAccounts, demoMode, syncHeatmap]);

  const days = activeCalendar?.days || [];
  const map = new Map(days.map(d => [d.date, Number(d.count) || 0]));

  const now = new Date();
  let endUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (days.length) {
    const latestStr = days[days.length - 1]?.date;
    const latestMs = latestStr ? Date.parse(`${latestStr}T00:00:00Z`) : NaN;
    if (Number.isFinite(latestMs)) {
      const startWindowMs = endUtcMs - 363 * 86400000;
      const anyInWindow = days.some(d => {
        const ms = Date.parse(`${d.date}T00:00:00Z`);
        return Number.isFinite(ms) && ms >= startWindowMs && ms <= endUtcMs;
      });
      if (!anyInWindow || latestMs > endUtcMs) {
        endUtcMs = latestMs;
      }
    }
  }

  const endDate = new Date(endUtcMs);
  const startDate = new Date(endUtcMs - 363 * 86400000);
  startDate.setUTCDate(startDate.getUTCDate() - startDate.getUTCDay());
  const startUtcMs = startDate.getTime();

  const cells = [];
  const monthLabels = [];
  let lastMonth = -1;
  for (let i = 0; i < 371; i++) {
    const d = new Date(startUtcMs + i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const count = map.get(key) || 0;
    const weekIdx = Math.floor(i / 7);
    if (i % 7 === 0) {
      const m = d.getUTCMonth();
      if (m !== lastMonth) {
        monthLabels.push({
          weekIdx,
          label: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" })
        });
        lastMonth = m;
      }
    }
    cells.push({ key, count, future: d.getTime() > endUtcMs });
  }

  const totalSubmissions = cells.reduce((sum, cell) => sum + cell.count, 0);
  const activeDaysCount = activeCalendar?.totalActiveDays || cells.filter(c => c.count > 0).length;
  const shade = (count, future) =>
    future ? "rgba(30, 41, 59, 0.35)"
    : count === 0 ? "#1E293B"
    : count < 3 ? "#065F46"
    : count < 6 ? "#059669"
    : count < 10 ? "#10B981"
    : "#39FF88";

  return   <div className={panel}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className={heading}>Submission activity</h3>
      <p className={`mt-1 text-xs ${muted}`}>
        {combined
          ? "Combined daily submissions from connected platforms with calendar data · last 12 months"
          : `Daily submissions reported by ${account.platform} · last 12 months`}
      </p>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
        <span><strong className="font-mono text-sky-300">{totalSubmissions.toLocaleString("en-IN")}</strong> submissions</span>
        <span><strong className="font-mono text-emerald-300">{activeDaysCount}</strong> active days</span>
        <span className="text-orange-300"><strong className="font-mono">{activeCalendar?.streak || 0}</strong> day streak</span>
        {!demoMode && (
          <button
            type="button"
            onClick={() => syncHeatmap(true)}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-[#151F30] px-2.5 py-1.5 text-xs font-semibold text-sky-300 transition hover:border-sky-400 disabled:opacity-60"
          >
            <RefreshCw size={12} className={syncing ? "animate-spin" : ""} />
            {syncing ? "Syncing..." : "Sync heatmap"}
          </button>
        )}
      </div>
    </div>

    {syncError && (
      <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
        {syncError}
      </div>
    )}

    {syncing && !days.length ? (
      <div className="py-12 text-center text-sm text-slate-400">
        <RefreshCw size={22} className="mx-auto mb-2 animate-spin text-sky-400" />
        Syncing submission calendar...
      </div>
    ) : (
      <>
        <div className="mt-5 overflow-x-auto pb-2">
          <div className="min-w-[720px]">
            <div className="relative mb-1.5 h-4 text-[10px] font-mono text-slate-400">
              {monthLabels.map(m => (
                <span
                  key={`${m.label}-${m.weekIdx}`}
                  style={{ left: `${(m.weekIdx / 53) * 100}%` }}
                  className="absolute top-0"
                >
                  {m.label}
                </span>
              ))}
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-[4px]">
              {cells.map(day => (
                <div
                  key={day.key}
                  title={`${day.key}: ${day.count} submission${day.count === 1 ? "" : "s"}`}
                  className="h-[13px] w-[13px] rounded-[3px] transition-transform hover:scale-125"
                  style={{ backgroundColor: shade(day.count, day.future) }}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
          <span>Less</span>
          <div className="flex gap-1">
            {[0, 1, 3, 6, 10].map(n => (
              <span key={n} className="h-3 w-3 rounded-sm" style={{ backgroundColor: shade(n, false) }} />
            ))}
          </div>
          <span>More</span>
        </div>
        <p className="mt-3 text-[11px] text-slate-500">
          {days.length
            ? `Counts represent submissions, not unique problems solved (through ${endDate.toISOString().slice(0, 10)}).`
            : "No submissions recorded for this window yet, or the platform has not returned calendar entries yet."}
        </p>
      </>
    )}
  </div>;
}

function ContestInsights({ accounts, account, demoMode }) {
  const histories = usePlatformRatingHistories(accounts, demoMode);
  const selectedHistory = histories[account._id] || {};
  const rows = useMemo(() => (selectedHistory.points || []).map(h => ({
    ...h,
    label: new Date(h.date).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
    delta: Number(h.newRating) - Number(h.oldRating)
  })), [selectedHistory.points]);

  const best = rows.length ? Math.max(...rows.map(x => Number(x.newRating) || 0)) : 0;
  const bestRank = rows.filter(x => Number(x.rank) > 0).reduce((v, x) => !v || x.rank < v ? x.rank : v, 0);
  const avgRankRows = rows.filter(x => Number(x.rank) > 0);
  const avgRank = avgRankRows.length ? Math.round(avgRankRows.reduce((s, x) => s + x.rank, 0) / avgRankRows.length) : null;
  const latest = rows[rows.length - 1];
  const first = rows[0];
  const net = latest && first ? Number(latest.newRating) - Number(first.newRating) : 0;

  return <div className="space-y-5">
    <RatingComparisonChart accounts={accounts} histories={histories} dark />
    {selectedHistory.loading ? (
      <div className={`${panel} py-12 text-center text-slate-400`}>
        <RefreshCw className="mx-auto animate-spin" />
        Loading {platformLabel(account.platform)} contest details...
      </div>
    ) : rows.length ? (
      <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Best rating" value={best} accent="text-orange-300" />
          <Metric label="Latest rating" value={latest?.newRating} accent="text-sky-300" />
          <Metric label="Best contest rank" value={bestRank || "—"} accent="text-emerald-300" />
          <Metric label="Average rank" value={avgRank || "—"} accent="text-violet-300" />
        </div>
        <div className={panel}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className={heading}>Contest performance · {platformLabel(account.platform)}</h3>
              <p className={`mt-1 text-xs ${muted}`}>Rank data for @{account.handle}</p>
            </div>
            <span className={`font-mono text-sm ${net >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
              Rating change: {net >= 0 ? "+" : ""}{Math.round(net)}
            </span>
          </div>
          <div className="mt-4 h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows.slice(-12)} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid stroke="#263449" strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fill: "#94A3B8", fontSize: 10 }} />
                <YAxis tick={{ fill: "#94A3B8", fontSize: 10 }} />
                <Tooltip contentStyle={{ background: "#0B1220", border: "1px solid #334155", borderRadius: 12, color: "#E2E8F0" }} />
                <Bar dataKey="rank" name="Contest rank" fill="#F97316" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-slate-500">Lower rank numbers indicate better placements. Only contests with reported ranks are shown.</p>
        </div>
      </>
    ) : (
      <Empty
        icon={selectedHistory.error ? AlertCircle : Trophy}
        title={selectedHistory.error ? "Contest history unavailable" : "No contest records yet"}
        detail={selectedHistory.error || `No rating history is available for ${platformLabel(account.platform)}. Sync your profile after participating in a contest.`}
      />
    )}
  </div>;
}

function Difficulty({ stats, platform }) {
  const items = [
    ["Easy", stats.easyProblemsSolved, "#34D399"],
    ["Medium", stats.mediumProblemsSolved, "#FBBF24"],
    ["Hard", stats.hardProblemsSolved, "#FB7185"]
  ];
  const hasDifficultyData = items.some(([, value]) => value != null);
  if (!hasDifficultyData) {
    return <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Problems solved" value={stats.problemsSolved} />
        <Metric label="Contests participated" value={stats.contestsParticipated} accent="text-violet-300" />
        <Metric label="Current rating" value={stats.rating} accent="text-orange-300" />
      </div>
      <Empty
        icon={Gauge}
        title="Difficulty breakdown unavailable"
        detail={`${platformLabel(platform)} does not provide solved-problem totals by difficulty in the synced profile data.`}
      />
    </div>;
  }

  const total = items.reduce((s, x) => s + (Number(x[1]) || 0), 0);
  const accepted = Number(stats.acceptedSubmissions) || 0;
  const submissions = Number(stats.totalSubmissions) || 0;
  const rate = submissions ? Math.round(accepted / submissions * 100) : 0;

  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Unique problems" value={stats.problemsSolved} accent="text-sky-300" />
      <Metric label="Easy solved" value={stats.easyProblemsSolved} accent="text-emerald-300" />
      <Metric label="Medium solved" value={stats.mediumProblemsSolved} accent="text-amber-300" />
      <Metric label="Hard solved" value={stats.hardProblemsSolved} accent="text-rose-300" />
    </div>
    <div className={`${panel} grid gap-6 lg:grid-cols-[1fr_1fr]`}>
      <div>
        <h3 className={heading}>Difficulty distribution</h3>
        <p className={`mt-1 text-xs ${muted}`}>Solved problem counts by difficulty</p>
        <div className="mt-4 h-[270px]">
          {total ? <ResponsiveContainer width="100%" height="100%">
            <PieChart><Pie data={items.map(x => ({ name: x[0], value: Number(x[1]) || 0 }))} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="86%" paddingAngle={4}>
              {items.map(x => <Cell key={x[0]} fill={x[2]} />)}
            </Pie><Tooltip contentStyle={{ background: "#0B1220", border: "1px solid #334155", borderRadius: 10, color: "#E2E8F0" }} /></PieChart>
          </ResponsiveContainer> : <p className="pt-20 text-center text-sm text-slate-500">No difficulty data available.</p>}
        </div>
      </div>
      <div className="flex flex-col justify-center gap-5">
        {items.map(([label, value, color]) => <div key={label}>
          <div className="mb-2 flex justify-between text-sm"><span className="text-slate-300">{label}</span><strong className="font-mono text-slate-100">{Number(value || 0).toLocaleString()}</strong></div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full" style={{ width: `${total ? Number(value || 0) / total * 100 : 0}%`, background: color }} /></div>
        </div>)}
        <div className="rounded-xl border border-slate-700 bg-[#0B1220] p-4">
          <p className="text-xs uppercase tracking-wider text-slate-400">Submission acceptance ratio</p>
          <p className="mt-2 font-mono text-3xl font-bold text-sky-300">{submissions ? `${rate}%` : "—"}</p>
          <p className="mt-1 text-xs text-slate-500">{accepted.toLocaleString()} accepted / {submissions.toLocaleString()} total submissions</p>
        </div>
      </div>
    </div>
  </div>;
}

function TopicStrength({ topics, platform }) {
  const sorted = [...topics].filter(t => t?.slug && t?.name).sort((a, b) => Number(b.solved || 0) - Number(a.solved || 0));
  const low = [...sorted].reverse().slice(0, 8);
  if (!sorted.length) return <Empty icon={Brain} title="Topic data not available" detail={`${platformLabel(platform)} does not provide topic-tagged solve counts in the synced profile data.`} />;

  return <div className="space-y-5">
    <div className={panel}>
      <h3 className={heading}>Topic coverage map</h3>
      <p className={`mt-1 text-xs ${muted}`}>Solved counts by available topic tag. Counts may overlap because a problem can have multiple tags.</p>
      <div className="mt-5 space-y-3">
        {sorted.slice(0, 18).map((t, i) => {
          const max = Math.max(1, Number(sorted[0]?.solved) || 1);
          return <div key={t.slug}>
            <div className="mb-1 flex justify-between gap-3 text-xs"><span className="text-slate-300">{t.name}</span><span className="font-mono text-slate-400">{Number(t.solved || 0)}</span></div>
            <div className="h-2 rounded-full bg-slate-800"><div className="h-full rounded-full" style={{ width: `${Number(t.solved || 0) / max * 100}%`, background: COLORS[i % COLORS.length] }} /></div>
          </div>;
        })}
      </div>
    </div>
    <div className={panel}>
      <h3 className={heading}>Areas to explore</h3>
      <p className={`mt-1 text-xs ${muted}`}>Lowest solved-count topics in the available profile data—not a measure of ability.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {low.map(t => <a key={t.slug} href={`https://leetcode.com/tag/${encodeURIComponent(t.slug)}/`} target="_blank" rel="noreferrer"
          className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#151F30] p-4 transition hover:border-sky-500/70 hover:bg-[#19283B]">
          <span><strong className="block text-sm text-slate-100">{t.name}</strong><span className="mt-1 block text-xs text-slate-500">{Number(t.solved || 0)} tagged solves</span></span>
          <ExternalLink size={15} className="text-sky-300" />
        </a>)}
      </div>
    </div>
  </div>;
}


function TopicDistribution({ topics, stats, platform }) {
  const rows = [...topics]
    .filter(t => t?.name && Number(t.solved) > 0)
    .sort((a, b) => Number(b.solved || 0) - Number(a.solved || 0));

  const data = rows.slice(0, 10).map(t => ({
    name: t.name,
    value: Number(t.solved) || 0
  }));

  const colors = [
    "#39FF88", "#38BDF8", "#F97316", "#A78BFA",
    "#F43F5E", "#FACC15", "#2DD4BF", "#818CF8",
    "#FB923C", "#E879F9"
  ];

  if (!rows.length) {
    return <Empty icon={Brain} title="Topic data unavailable"
      detail={`${platformLabel(platform)} does not provide topic-tagged solve counts in the synced profile data.`} />;
  }

  const total = rows.reduce((sum, t) => sum + Number(t.solved || 0), 0);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Topics tracked" value={rows.length} />
        <Metric label="Tagged solves" value={total} accent="text-sky-300" />
        <Metric label="Unique problems" value={stats.problemsSolved} accent="text-orange-300" />
      </div>

      <div className={`${panel} grid gap-5 lg:grid-cols-2`}>
        <div>
          <h3 className={heading}>Topic & problem distribution</h3>
          <p className={`mt-1 text-xs ${muted}`}>Top 10 topics by tagged solve count</p>
          <div className="mt-4 h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name"
                  innerRadius="54%" outerRadius="82%" paddingAngle={3}>
                  {data.map((item, i) => (
                    <Cell key={item.name} fill={colors[i % colors.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{
                  background: "#080F19",
                  border: "1px solid #263449",
                  borderRadius: 10,
                  color: "#E2E8F0"
                }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <p className="text-center font-mono text-xs text-slate-400">
            {total.toLocaleString()} tagged solves
          </p>
        </div>

        <div>
          <h3 className={heading}>Topic breakdown</h3>
          <div className="mt-4 max-h-[340px] space-y-3 overflow-y-auto pr-2">
            {rows.slice(0, 18).map((topic, i) => (
              <div key={topic.slug || topic.name}>
                <div className="mb-1 flex justify-between gap-3 text-xs">
                  <span className="text-slate-300">{topic.name}</span>
                  <span className="font-mono text-sky-300">{topic.solved}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full rounded-full"
                    style={{
                      width: `${Number(topic.solved || 0) / Math.max(1, Number(rows[0].solved)) * 100}%`,
                      background: colors[i % colors.length]
                    }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Topic counts can overlap because one problem may belong to multiple topics.
      </p>
    </div>
  );
}
function Goals({ account, stats, demoMode }) {
  const [goals, setGoals] = useState([]);
  const [title, setTitle] = useState("");
  const [metric, setMetric] = useState("problemsSolved");
  const [target, setTarget] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const availableMetrics = METRICS.filter(([value]) => stats[value] != null);
  const selectedMetric = availableMetrics.some(([value]) => value === metric)
    ? metric
    : availableMetrics[0]?.[0] || "";

  async function load() {
    if (demoMode) { setGoals([]); return; }
    setLoading(true);
    try {
      const { data } = await api.get(`/analytics/leetcode-goals/${account._id}`);
      setGoals(data.goals || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load goals.");
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [account._id, demoMode]);

  async function createGoal(e) {
    e.preventDefault();
    if (!selectedMetric) {
      setError("Sync this profile before creating a metric-based goal.");
      return;
    }
    if (demoMode) { setError("Goals are saved to your account. Sign in to create persistent goals."); return; }
    try {
      const { data } = await api.post(`/analytics/leetcode-goals/${account._id}`, {
        title, metric: selectedMetric, target: Number(target), dueDate: dueDate || null
      });
      setGoals(old => [data.goal, ...old]);
      setTitle(""); setTarget(""); setDueDate(""); setError("");
    } catch (err) { setError(err.response?.data?.message || "Could not create goal."); }
  }

  async function removeGoal(id) {
    try {
      await api.delete(`/analytics/leetcode-goals/${id}`);
      setGoals(old => old.filter(g => g._id !== id));
    } catch (err) { setError(err.response?.data?.message || "Could not delete goal."); }
  }

  return <div className="space-y-5">
    <div className={panel}>
      <div className="flex items-center gap-2"><Target className="text-orange-300" /><h3 className={heading}>Create a milestone for @{account.handle}</h3></div>
      <form onSubmit={createGoal} className="mt-5 grid gap-3 md:grid-cols-2">
        <input required maxLength={80} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Reach 500 solved problems"
          className="rounded-xl border border-slate-700 bg-[#0B1220] px-4 py-3 text-sm text-slate-100 outline-none focus:border-sky-400" />
        <select value={selectedMetric} onChange={e => setMetric(e.target.value)} disabled={!availableMetrics.length} className="rounded-xl border border-slate-700 bg-[#0B1220] px-4 py-3 text-sm text-slate-100 disabled:opacity-50">
          {availableMetrics.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <input required type="number" min="1" max="10000000" value={target} onChange={e => setTarget(e.target.value)} placeholder="Target value"
          className="rounded-xl border border-slate-700 bg-[#0B1220] px-4 py-3 text-sm text-slate-100 outline-none focus:border-sky-400" />
        <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
          className="rounded-xl border border-slate-700 bg-[#0B1220] px-4 py-3 text-sm text-slate-300" />
        <button disabled={!availableMetrics.length} className="rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-50 md:col-span-2"><Plus size={16} className="mr-2 inline" />Save goal</button>
      </form>
      {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}
      {demoMode && <p className="mt-3 text-xs text-amber-300">Demo mode: sign in to save goals permanently.</p>}
    </div>
    <div className={panel}>
      <div className="flex items-center justify-between"><h3 className={heading}>Your milestones</h3><button onClick={load} className="text-slate-400 hover:text-sky-300"><RefreshCw size={16} /></button></div>
      {loading ? <p className="py-8 text-center text-sm text-slate-400">Loading goals...</p> : goals.length ? <div className="mt-4 space-y-3">
        {goals.map(g => <div key={g._id} className="rounded-xl border border-slate-700 bg-[#151F30] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="font-semibold text-slate-100">{g.title}</p><p className="mt-1 text-xs text-slate-500">{METRICS.find(x => x[0] === g.metric)?.[1]} · {g.dueDate ? `Due ${new Date(g.dueDate).toLocaleDateString("en-IN")}` : "No deadline"}</p></div>
            <div className="flex items-center gap-3"><strong className="font-mono text-sm text-sky-300">{g.current} / {g.target}</strong><button onClick={() => removeGoal(g._id)} title="Delete goal" className="text-slate-500 hover:text-rose-300"><Trash2 size={15} /></button></div>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800"><div className={`h-full rounded-full ${g.completed ? "bg-emerald-400" : "bg-gradient-to-r from-sky-500 to-orange-400"}`} style={{ width: `${g.progress}%` }} /></div>
          <p className="mt-2 text-right text-xs text-slate-400">{g.completed ? "Milestone reached" : `${g.progress}% complete`}</p>
        </div>)}
      </div> : <p className="py-8 text-center text-sm text-slate-500">No goals yet. Set a target and let CodeAtlas track your progress after each sync.</p>}
    </div>
  </div>;
}

const STARTER_LISTS = [
  {
    title: "Interview Core Patterns",
    description: "High-frequency arrays, sliding window, trees & DP warmups.",
    externalUrl: "https://leetcode.com/studyplan/top-interview-150/",
    items: [
      { title: "Two Sum", difficulty: "Easy", url: "https://leetcode.com/problems/two-sum/" },
      { title: "Longest Substring Without Repeating Characters", difficulty: "Medium", url: "https://leetcode.com/problems/longest-substring-without-repeating-characters/" },
      { title: "Binary Tree Level Order Traversal", difficulty: "Medium", url: "https://leetcode.com/problems/binary-tree-level-order-traversal/" },
      { title: "Course Schedule", difficulty: "Medium", url: "https://leetcode.com/problems/course-schedule/" },
      { title: "Merge K Sorted Lists", difficulty: "Hard", url: "https://leetcode.com/problems/merge-k-sorted-lists/" }
    ]
  },
  {
    title: "Dynamic Programming Ladder",
    description: "Classic 1D/2D DP transitions for contest & interview prep.",
    externalUrl: "https://leetcode.com/studyplan/dynamic-programming/",
    items: [
      { title: "Climbing Stairs", difficulty: "Easy", url: "https://leetcode.com/problems/climbing-stairs/" },
      { title: "Coin Change", difficulty: "Medium", url: "https://leetcode.com/problems/coin-change/" },
      { title: "Longest Increasing Subsequence", difficulty: "Medium", url: "https://leetcode.com/problems/longest-increasing-subsequence/" },
      { title: "Edit Distance", difficulty: "Medium", url: "https://leetcode.com/problems/edit-distance/" }
    ]
  }
];

function StudyLists({ account, demoMode }) {
  const [lists, setLists] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [itemForms, setItemForms] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    if (demoMode) {
      setLists(prev => prev.length ? prev : [{
        _id: "demo-list-1",
        ...STARTER_LISTS[0],
        items: STARTER_LISTS[0].items.map((item, idx) => ({
          _id: `demo-item-${idx}`,
          ...item,
          solved: idx < 2
        }))
      }]);
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.get(`/analytics/study-lists/${account._id}`);
      setLists(data.lists || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load study lists.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [account._id, demoMode]);

  async function createList(payload) {
    if (demoMode) {
      const next = {
        _id: `demo-list-${Date.now()}`,
        title: payload.title,
        description: payload.description || "",
        externalUrl: payload.externalUrl || null,
        items: (payload.items || []).map((item, idx) => ({
          _id: `demo-item-${Date.now()}-${idx}`,
          ...item,
          solved: false
        }))
      };
      setLists(old => [next, ...old]);
      return true;
    }

    try {
      const { data } = await api.post(`/analytics/study-lists/${account._id}`, payload);
      setLists(old => [data.list, ...old]);
      setError("");
      return true;
    } catch (err) {
      setError(err.response?.data?.message || "Could not create study list.");
      return false;
    }
  }

  async function handleCreateSubmit(e) {
    e.preventDefault();
    const ok = await createList({ title, description, externalUrl });
    if (ok) {
      setTitle("");
      setDescription("");
      setExternalUrl("");
    }
  }

  async function handleAddItem(e, listId) {
    e.preventDefault();
    const draft = itemForms[listId] || {};
    if (!draft.title?.trim()) return;

    if (demoMode) {
      setLists(old => old.map(l => l._id === listId ? {
        ...l,
        items: [...l.items, {
          _id: `demo-item-${Date.now()}`,
          title: draft.title.trim(),
          url: draft.url?.trim() || null,
          difficulty: draft.difficulty || "Medium",
          solved: false
        }]
      } : l));
      setItemForms(old => ({ ...old, [listId]: { title: "", url: "", difficulty: "Medium" } }));
      return;
    }

    try {
      const { data } = await api.post(`/analytics/study-lists/${listId}/items`, {
        title: draft.title,
        url: draft.url,
        difficulty: draft.difficulty || "Medium"
      });
      setLists(old => old.map(l => l._id === listId ? data.list : l));
      setItemForms(old => ({ ...old, [listId]: { title: "", url: "", difficulty: "Medium" } }));
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not add problem.");
    }
  }

  async function handleToggleItem(listId, itemId) {
    if (demoMode) {
      setLists(old => old.map(l => l._id === listId ? {
        ...l,
        items: l.items.map(it => it._id === itemId ? { ...it, solved: !it.solved } : it)
      } : l));
      return;
    }

    try {
      const { data } = await api.patch(`/analytics/study-lists/${listId}/items/${itemId}`);
      setLists(old => old.map(l => l._id === listId ? data.list : l));
    } catch (err) {
      setError(err.response?.data?.message || "Could not update problem status.");
    }
  }

  async function handleDeleteList(listId) {
    if (demoMode) {
      setLists(old => old.filter(l => l._id !== listId));
      return;
    }

    try {
      await api.delete(`/analytics/study-lists/${listId}`);
      setLists(old => old.filter(l => l._id !== listId));
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete study list.");
    }
  }

  const diffBadge = {
    Easy: "bg-emerald-500/15 text-emerald-300",
    Medium: "bg-amber-500/15 text-amber-300",
    Hard: "bg-rose-500/15 text-rose-300"
  };

  return (
    <div className="space-y-5">
      <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ListChecks className="text-sky-300" />
            <h3 className={heading}>Create a study list</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {account.platform === "leetcode" && STARTER_LISTS.map(starter => (
              <button
                key={starter.title}
                type="button"
                onClick={() => createList(starter)}
                className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20"
              >
                + Import {starter.title}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleCreateSubmit} className="mt-5 grid gap-3 md:grid-cols-2">
          <input
            required
            maxLength={80}
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. Blind 75 / Graph Revision"
            className="rounded-xl border border-slate-700 bg-[#0B1220] px-4 py-3 text-sm text-slate-100 outline-none focus:border-sky-400"
          />
          <input
            type="url"
            maxLength={300}
            value={externalUrl}
            onChange={e => setExternalUrl(e.target.value)}
            placeholder="Optional public problem list URL (https://...)"
            className="rounded-xl border border-slate-700 bg-[#0B1220] px-4 py-3 text-sm text-slate-100 outline-none focus:border-sky-400"
          />
          <input
            maxLength={240}
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Short description or focus area (optional)"
            className="rounded-xl border border-slate-700 bg-[#0B1220] px-4 py-3 text-sm text-slate-100 outline-none focus:border-sky-400 md:col-span-2"
          />
          <button className="rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 md:col-span-2">
            <Plus size={16} className="mr-2 inline" />Create study list
          </button>
        </form>
        {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}
      </div>

      <div className={panel}>
        <div className="flex items-center justify-between">
          <h3 className={heading}>Your study collections</h3>
          <button type="button" onClick={load} className="text-slate-400 hover:text-sky-300">
            <RefreshCw size={16} />
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-400">Loading study lists...</p>
        ) : lists.length ? (
          <div className="mt-4 space-y-4">
            {lists.map(studyList => {
              const items = studyList.items || [];
              const solvedCount = items.filter(it => it.solved).length;
              const pct = items.length ? Math.round((solvedCount / items.length) * 100) : 0;
              const draft = itemForms[studyList._id] || { title: "", url: "", difficulty: "Medium" };

              return (
                <div key={studyList._id} className="rounded-xl border border-slate-700 bg-[#151F30] p-4 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-slate-100">{studyList.title}</h4>
                        {studyList.externalUrl && (
                          <a
                            href={studyList.externalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-sky-300 hover:underline"
                          >
                            Source list <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                      {studyList.description && (
                        <p className="mt-1 text-xs text-slate-400">{studyList.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-sky-300">
                        {solvedCount} / {items.length} solved ({pct}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteList(studyList._id)}
                        title="Delete study list"
                        className="text-slate-500 hover:text-rose-300"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {items.length > 0 && (
                    <div className="space-y-2">
                      {items.map(item => (
                        <div
                          key={item._id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/60 bg-[#0B1220] px-3 py-2"
                        >
                          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
                            <input
                              type="checkbox"
                              checked={Boolean(item.solved)}
                              onChange={() => handleToggleItem(studyList._id, item._id)}
                              className="h-4 w-4 accent-emerald-400"
                            />
                            <span className={item.solved ? "line-through text-slate-500" : ""}>
                              {item.title}
                            </span>
                          </label>
                          <div className="flex items-center gap-2">
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${diffBadge[item.difficulty] || diffBadge.Medium}`}>
                              {item.difficulty || "Medium"}
                            </span>
                            {item.url && (
                              <a
                                href={item.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sky-300 hover:text-sky-200"
                                title="Open problem"
                              >
                                <ExternalLink size={13} />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={e => handleAddItem(e, studyList._id)}
                    className="grid gap-2 pt-1 sm:grid-cols-[1.4fr_1.3fr_auto_auto]"
                  >
                    <input
                      required
                      maxLength={120}
                      value={draft.title}
                      onChange={e => setItemForms(old => ({
                        ...old,
                        [studyList._id]: { ...draft, title: e.target.value }
                      }))}
                      placeholder="Add problem title"
                      className="rounded-lg border border-slate-700 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 outline-none focus:border-sky-400"
                    />
                    <input
                      type="url"
                      maxLength={300}
                      value={draft.url}
                      onChange={e => setItemForms(old => ({
                        ...old,
                        [studyList._id]: { ...draft, url: e.target.value }
                      }))}
                      placeholder="Problem URL (optional)"
                      className="rounded-lg border border-slate-700 bg-[#0B1220] px-3 py-2 text-xs text-slate-100 outline-none focus:border-sky-400"
                    />
                    <select
                      value={draft.difficulty}
                      onChange={e => setItemForms(old => ({
                        ...old,
                        [studyList._id]: { ...draft, difficulty: e.target.value }
                      }))}
                      className="rounded-lg border border-slate-700 bg-[#0B1220] px-3 py-2 text-xs text-slate-100"
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                    <button
                      type="submit"
                      className="rounded-lg bg-sky-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-400"
                    >
                      Add
                    </button>
                  </form>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-500">
            No study lists yet. Create a collection to organize your practice.
          </p>
        )}
      </div>

      {account.platform === "leetcode" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700/70 bg-[#101827]/95 px-5 py-4 text-xs text-slate-400">
          <span>
            LeetCode does not expose private user lists via its public API. Manage your custom checklists and public list links here.
          </span>
          <a
            href="https://leetcode.com/list/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-bold text-sky-300 hover:underline"
          >
            Open LeetCode My Lists <ExternalLink size={13} />
          </a>
        </div>
      ) : (
        <p className="rounded-2xl border border-slate-700/70 bg-[#101827]/95 px-5 py-4 text-xs text-slate-400">
          These checklists are saved for @{account.handle} and are not imported from the platform.
        </p>
      )}
    </div>
  );
}

export default function LeetCodeWorkspace({
  accounts = [],
  mode,
  demoMode = false,
  onAccountUpdated,
  selectedPlatform = "all"
}) {
  const list = accounts;
  const [selectedId, setSelectedId] = useState("");
  const account = list.find(a => a._id === selectedId) || list[0] || null;
  const heatmapAccounts = useMemo(
    () => (selectedPlatform === "all" ? list : account ? [account] : [])
      .filter(item => ACTIVITY_PLATFORMS.includes(item.platform)),
    [account, list, selectedPlatform]
  );
  const profileStats = account?.currentStats || {};
  const [topicSyncing, setTopicSyncing] = useState(false);
  const [topicSyncError, setTopicSyncError] = useState("");
  const autoSyncedTopicIds = useRef(new Set());
  const stats = selectedPlatform === "all" && list.length > 1
    ? list.reduce((totals, item) => {
        const accountStats = item.currentStats || {};
        [
          "problemsSolved",
          "easyProblemsSolved",
          "mediumProblemsSolved",
          "hardProblemsSolved",
          "contestsParticipated",
          "totalSubmissions",
          "acceptedSubmissions"
        ].forEach(key => {
          if (accountStats[key] != null) {
            totals[key] = (totals[key] || 0) + (Number(accountStats[key]) || 0);
          }
        });
        return totals;
      }, { rating: "Mixed" })
    : profileStats;
  const topics = selectedPlatform === "all"
    ? [...list.reduce((totals, item) => {
        (item.currentStats?.topicStats || []).forEach(topic => {
          const key = topic.slug || topic.name;
          if (!key) return;
          const current = totals.get(key) || { ...topic, solved: 0 };
          current.solved += Number(topic.solved) || 0;
          totals.set(key, current);
        });
        return totals;
      }, new Map()).values()]
    : profileStats.topicStats || [];

  useEffect(() => {
    if (
      demoMode ||
      !["topics", "topicDistribution", "practice"].includes(mode)
    ) {
      return undefined;
    }

    const accountsMissingTopics = list.filter(item =>
      ["codeforces", "leetcode"].includes(item.platform) &&
      item._id &&
      (!Array.isArray(item.currentStats?.topicStats) || !item.currentStats.topicStats.length) &&
      !autoSyncedTopicIds.current.has(item._id)
    );
    if (!accountsMissingTopics.length) return undefined;

    accountsMissingTopics.forEach(item => autoSyncedTopicIds.current.add(item._id));
    setTopicSyncing(true);
    setTopicSyncError("");

    Promise.all(accountsMissingTopics.map(async item => {
      try {
        const { data } = await api.post(`/sync/${item._id}`);
        const profile = data?.profile;
        if (!Array.isArray(profile?.stats?.topicStats)) {
          throw new Error("Sync completed without topic data.");
        }
        onAccountUpdated?.(item._id, profile);
        return null;
      } catch (syncError) {
        return syncError.response?.data?.message || syncError.message || "Could not sync topic data.";
      }
    })).then(errors => {
      setTopicSyncError(errors.filter(Boolean).join(" "));
      setTopicSyncing(false);
    });
  }, [demoMode, list, mode, onAccountUpdated]);

  const sections = {
    activity: ["Submission activity", "Review synced activity totals or daily history where available.", Activity],
    contests: ["Contest intelligence", "Rating trajectory, rank consistency and performance.", Trophy],
    topics: ["Topic intelligence", "Understand your topic coverage and areas to explore.", Brain],
    practice: ["Smart practice recommendations", "Find topics worth exploring next when topic data is available.", Zap],
    difficulty: ["Difficulty progress", "Track your Easy, Medium and Hard progression.", Gauge],
    goals: ["Goals & milestones", "Set measurable targets and track real progress.", Target],
    lists: ["Study Lists", "Organize practice by connected profile.", Code2]
  };
  const [title, subtitle, Icon] = sections[mode] || sections.topics;

  if (!account) return <Empty icon={Code2} title="Connect a platform account" detail="Add and sync a profile to unlock this workspace." />;

  return <section className="relative space-y-5 overflow-hidden rounded-3xl border border-slate-700/70 bg-[#0B1220] p-4 sm:p-6">
    <div className="pointer-events-none absolute -right-28 -top-28 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />
    <div className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl" />
    <div className="relative flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[.22em] text-sky-300"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> CODEATLAS / {selectedPlatform === "all" ? "ALL PLATFORMS" : platformLabel(account.platform).toUpperCase()} INTELLIGENCE</p>
        <h2 className="mt-2 flex items-center gap-3 text-2xl font-black tracking-tight text-white sm:text-3xl"><Icon className="text-orange-300" />{title}</h2>
        <p className="mt-2 text-sm text-slate-400">{subtitle}</p>
      </div>
      {list.length > 1 && <select value={account._id} onChange={e => setSelectedId(e.target.value)} aria-label="Select profile for detailed section data" className="rounded-xl border border-slate-700 bg-[#151F30] px-3 py-2.5 text-sm text-slate-200">
        {list.map(a => <option key={a._id} value={a._id}>{platformLabel(a.platform)} · @{a.handle}</option>)}
      </select>}
      {list.length === 1 && <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-4 py-2 font-mono text-xs text-sky-200">{platformLabel(account.platform)} · @{account.handle}</span>}
    </div>

    <div className="relative grid gap-3 sm:grid-cols-3">
      <Metric label="Problems solved" value={stats.problemsSolved} />
      <Metric label="Contest rating" value={stats.rating ?? "—"} accent="text-orange-300" />
      <Metric label="Contests attended" value={stats.contestsParticipated} accent="text-violet-300" />
    </div>

    <div className="relative">
      {["topics", "topicDistribution", "practice"].includes(mode) && (topicSyncing || topicSyncError) && (
        <div className={`mb-4 rounded-xl border px-4 py-2.5 text-xs ${topicSyncError
          ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
          : "border-sky-500/30 bg-sky-500/10 text-sky-200"}`}>
          {topicSyncing ? "Syncing topic-tagged solves from connected profiles..." : topicSyncError}
        </div>
      )}
      {mode === "activity" && (heatmapAccounts.length
        ? <Heatmap
            account={heatmapAccounts[0]}
            accounts={heatmapAccounts}
            calendar={profileStats.activityCalendar}
            combined={selectedPlatform === "all"}
            demoMode={demoMode}
            onAccountUpdated={onAccountUpdated}
          />
        : <PlatformActivity account={account} stats={stats} selectedPlatform={selectedPlatform} />)}
      {mode === "contests" && <ContestInsights accounts={list} account={account} demoMode={demoMode} />}
      {mode === "topics" && <TopicStrength topics={topics} platform={selectedPlatform} />}
      {mode === "topicDistribution" && <TopicDistribution topics={topics} stats={stats} platform={selectedPlatform} />}
      {mode === "practice" && (topics.length
        ? <div className="grid gap-4 sm:grid-cols-2">{[...topics].filter(t => t?.slug && t?.name).sort((a,b) => Number(a.solved || 0) - Number(b.solved || 0)).slice(0,12).map((t,i) => (<a key={`${t.slug}-${i}`} href={`https://leetcode.com/tag/${encodeURIComponent(t.slug)}/`} target="_blank" rel="noreferrer" className="rounded-xl border border-slate-700 bg-[#111D2C] p-5 no-underline transition hover:border-orange-400"><p className="font-mono text-xs text-orange-300">TARGET 0{i+1}</p><h3 className="mt-2 font-bold text-slate-100">{t.name}</h3><p className="mt-1 text-xs text-slate-400">{Number(t.solved || 0)} tagged solves</p><p className="mt-3 text-xs text-sky-300">Explore problems →</p></a>))}</div>
        : <Empty icon={Zap} title="Topic recommendations unavailable" detail="The selected profiles do not include topic-tagged solve data to base recommendations on." />)}
      {mode === "difficulty" && <Difficulty stats={stats} platform={selectedPlatform} />}
      {mode === "goals" && <Goals account={account} stats={profileStats} demoMode={demoMode} />}
      {mode === "lists" && <StudyLists account={account} demoMode={demoMode} />}
    </div>
    {mode === "practice" && topics.length > 0 && <p className="relative text-xs text-slate-500">Recommendations use the lowest available tagged solve counts. They are coverage signals, not a judgment of skill or a claim that these topics are objectively weak.</p>}
    <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4 text-[10px] font-mono uppercase tracking-wider text-slate-500">
      <span>DATA SOURCE: {selectedPlatform === "all" ? "CONNECTED PLATFORM PROFILES" : `${platformLabel(account.platform).toUpperCase()} PROFILE`}</span>
      <span>LAST SYNC: {account.lastSyncedAt ? new Date(account.lastSyncedAt).toLocaleString("en-IN") : "NOT SYNCED"}</span>
    </div>
  </section>;
}