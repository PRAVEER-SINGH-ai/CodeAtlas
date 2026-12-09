import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import { RefreshCw, TrendingUp } from "lucide-react";

const PLATFORM_COLORS = {
  codeforces: "#2563EB",
  leetcode: "#F97316",
  codechef: "#A16207",
  atcoder: "#64748B",
  geeksforgeeks: "#16A34A"
};

const PLATFORM_LABELS = {
  codeforces: "Codeforces",
  leetcode: "LeetCode",
  codechef: "CodeChef",
  atcoder: "AtCoder",
  geeksforgeeks: "GeeksforGeeks"
};

function platformLabel(platform) {
  return PLATFORM_LABELS[platform] || platform;
}

export function RatingComparisonChart({ accounts, histories, dark = false }) {
  const loading = accounts.some(account => histories[account._id]?.loading);
  const allSeries = accounts.map((account, index) => ({
    account,
    dataKey: `rating_${index}`,
    name: `${platformLabel(account.platform)} · @${account.handle}`,
    color: PLATFORM_COLORS[account.platform] || "#64748B",
    points: histories[account._id]?.points || []
  }));
  const series = loading ? allSeries : allSeries.filter(item => item.points.length > 0);

  const rowsByTime = new Map();
  series.forEach(item => {
    item.points.forEach(point => {
      const timestamp = new Date(point.date).getTime();
      if (!Number.isFinite(timestamp)) return;
      const row = rowsByTime.get(timestamp) || { timestamp };
      row[item.dataKey] = point.rating;
      rowsByTime.set(timestamp, row);
    });
  });

  const chartData = [...rowsByTime.values()].sort((a, b) => a.timestamp - b.timestamp);

  const textColor = dark ? "#94a3b8" : "#64748b";
  const gridColor = dark ? "#263449" : "#e2e8f0";
  const tooltipStyle = dark
    ? { background: "#0B1220", border: "1px solid #334155", borderRadius: 12, color: "#E2E8F0" }
    : { borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 };

  return (
    <div className={`rounded-2xl border p-5 ${dark ? "border-slate-700/70 bg-[#101827]/95" : "border-slate-100 bg-white shadow-sm"}`}>
      <div>
        <h3 className={`font-extrabold ${dark ? "text-slate-100" : "text-slate-900"}`}>
          Rating comparison
        </h3>
        <p className={`mt-1 text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>
          Each line uses its platform color. Rating scales differ, so compare trends rather than absolute values.
        </p>
      </div>

      {loading ? (
        <div className={`flex h-[320px] items-center justify-center gap-2 text-sm ${dark ? "text-slate-400" : "text-slate-500"}`}>
          <RefreshCw size={17} className="animate-spin" />
          Loading platform rating histories...
        </div>
      ) : chartData.length ? (
        <div className="mt-4 h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 12, left: -15, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
              <XAxis
                dataKey="timestamp"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={value => new Date(value).toLocaleDateString("en-IN", { month: "short", year: "2-digit" })}
                tick={{ fontSize: 10, fill: textColor }}
                axisLine={false}
                tickLine={false}
                minTickGap={30}
              />
              <YAxis
                domain={["auto", "auto"]}
                tick={{ fontSize: 11, fill: textColor }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                labelFormatter={value => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                formatter={(value, name) => [Number(value).toLocaleString("en-IN"), name]}
                contentStyle={tooltipStyle}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: textColor, paddingTop: 8 }} />
              {series.map(item => (
                <Line
                  key={item.dataKey}
                  type="monotone"
                  dataKey={item.dataKey}
                  name={item.name}
                  stroke={item.color}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, stroke: "#fff", strokeWidth: 1 }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className={`flex min-h-[300px] flex-col items-center justify-center rounded-xl px-5 text-center ${dark ? "bg-[#0B1220]" : "bg-slate-50"}`}>
          <TrendingUp size={34} className={dark ? "text-slate-600" : "text-slate-300"} />
          <h4 className={`mt-3 font-bold ${dark ? "text-slate-200" : "text-slate-700"}`}>
            No rating history available
          </h4>
          <p className={`mt-2 max-w-lg text-xs leading-5 ${dark ? "text-slate-400" : "text-slate-500"}`}>
            {accounts.map(account => histories[account._id]?.error).filter(Boolean).join(" ") ||
              "Sync profiles with contest ratings to compare their history here."}
          </p>
        </div>
      )}
    </div>
  );
}
