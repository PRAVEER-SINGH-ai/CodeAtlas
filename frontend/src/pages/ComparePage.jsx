import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, ArrowLeftRight, Search, Code2,
  AlertCircle, UserRound, Crown, Brain
} from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "../components/NotificationBell";

const platformNames = {
  codeforces: "Codeforces",
  leetcode: "LeetCode",
  codechef: "CodeChef",
  atcoder: "AtCoder",
  geeksforgeeks: "GeeksforGeeks"
};

const demoTopicComparison = {
  profiles: [
    { handle: "leetcode_demo", platform: "leetcode" },
    { handle: "sample_lc", platform: "leetcode" }
  ],
  metrics: [
    { slug: "arrays", name: "Array", difference: 12, values: [{ handle: "leetcode_demo", value: 88 }, { handle: "sample_lc", value: 76 }] },
    { slug: "dynamic-programming", name: "Dynamic Programming", difference: 28, values: [{ handle: "leetcode_demo", value: 70 }, { handle: "sample_lc", value: 42 }] },
    { slug: "greedy", name: "Greedy", difference: 26, values: [{ handle: "leetcode_demo", value: 61 }, { handle: "sample_lc", value: 35 }] },
    { slug: "graphs", name: "Graph Theory", difference: 8, values: [{ handle: "leetcode_demo", value: 42 }, { handle: "sample_lc", value: 50 }] },
    { slug: "trees", name: "Tree", difference: 9, values: [{ handle: "leetcode_demo", value: 31 }, { handle: "sample_lc", value: 40 }] }
  ],
  summary: {
    topicsCompared: 5,
    sharedTopics: 5,
    topicsSolved: [{ handle: "leetcode_demo", count: 5 }, { handle: "sample_lc", count: 5 }],
    taggedSolves: [{ handle: "leetcode_demo", count: 292 }, { handle: "sample_lc", count: 243 }]
  },
  note: "Topic-tag counts can overlap because one solved problem may have multiple tags; counts show coverage, not skill."
};

function makeDemoTopicComparisonFor(handles) {
  return {
    ...demoTopicComparison,
    profiles: demoTopicComparison.profiles.map((profile, index) => ({
      ...profile,
      handle: handles[index]
    })),
    metrics: demoTopicComparison.metrics.map(topic => ({
      ...topic,
      values: topic.values.map((item, index) => ({
        ...item,
        handle: handles[index]
      }))
    })),
    summary: {
      ...demoTopicComparison.summary,
      topicsSolved: demoTopicComparison.summary.topicsSolved.map((item, index) => ({
        ...item,
        handle: handles[index]
      })),
      taggedSolves: demoTopicComparison.summary.taggedSolves.map((item, index) => ({
        ...item,
        handle: handles[index]
      }))
    }
  };
}

const demoComparison = {
  users: {
    user1: {
      name: "Demo Developer",
      username: "demo_developer",
      accounts: [
        {
          platform: "codeforces",
          handle: "tourist",
          profileUrl: "https://codeforces.com/profile/tourist",
          currentStats: { rating: 1701, maxRating: 1842, problemsSolved: 420, contestsParticipated: 86 }
        },
        {
          platform: "leetcode",
          handle: "leetcode_demo",
          profileUrl: "https://leetcode.com/u/leetcode_demo/",
          currentStats: {
            rating: 1701,
            maxRating: 1800,
            problemsSolved: 550,
            contestsParticipated: 40,
            easyProblemsSolved: 220,
            mediumProblemsSolved: 260,
            hardProblemsSolved: 70,
            totalSubmissions: 1500,
            acceptedSubmissions: 1050,
            topicStats: demoTopicComparison.metrics.map(topic => ({
              name: topic.name,
              slug: topic.slug,
              solved: topic.values[0].value
            })),
            activityCalendar: { streak: 8, totalActiveDays: 160 }
          }
        },
        {
          platform: "codechef",
          handle: "demo_cc",
          profileUrl: "https://www.codechef.com/users/demo_cc",
          currentStats: { rating: 1500, maxRating: 1620, problemsSolved: 210, contestsParticipated: 22 }
        },
        {
          platform: "atcoder",
          handle: "demo_at",
          profileUrl: "https://atcoder.jp/users/demo_at",
          currentStats: { rating: 1320, maxRating: 1480, problemsSolved: 300, contestsParticipated: 25 }
        },
        {
          platform: "geeksforgeeks",
          handle: "demo_gfg",
          profileUrl: "https://www.geeksforgeeks.org/user/demo_gfg/",
          currentStats: {
            rating: 1450,
            maxRating: 1450,
            problemsSolved: 160,
            contestsParticipated: 18,
            easyProblemsSolved: 60,
            mediumProblemsSolved: 40,
            hardProblemsSolved: 20
          }
        }
      ]
    },
    user2: {
      name: "Sample Coder",
      username: "sample_coder",
      accounts: [
        {
          platform: "codeforces",
          handle: "sample_cf",
          profileUrl: "https://codeforces.com/profile/sample_cf",
          currentStats: { rating: 1850, maxRating: 1920, problemsSolved: 380, contestsParticipated: 72 }
        },
        {
          platform: "codechef",
          handle: "sample_cc",
          profileUrl: "https://www.codechef.com/users/sample_cc",
          currentStats: { rating: 1750, maxRating: 1810, problemsSolved: 260, contestsParticipated: 30 }
        },
        {
          platform: "leetcode",
          handle: "sample_lc",
          profileUrl: "https://leetcode.com/u/sample_lc/",
          currentStats: {
            rating: 1900,
            maxRating: 1980,
            problemsSolved: 500,
            contestsParticipated: 58,
            easyProblemsSolved: 195,
            mediumProblemsSolved: 240,
            hardProblemsSolved: 65,
            totalSubmissions: 1320,
            acceptedSubmissions: 910,
            topicStats: demoTopicComparison.metrics.map(topic => ({
              name: topic.name,
              slug: topic.slug,
              solved: topic.values[1].value
            })),
            activityCalendar: { streak: 3, totalActiveDays: 142 }
          }
        },
        {
          platform: "atcoder",
          handle: "sample_at",
          profileUrl: "https://atcoder.jp/users/sample_at",
          currentStats: { rating: 1450, maxRating: 1580, problemsSolved: 250, contestsParticipated: 15 }
        },
        {
          platform: "geeksforgeeks",
          handle: "sample_gfg",
          profileUrl: "https://www.geeksforgeeks.org/user/sample_gfg/",
          currentStats: {
            rating: 1600,
            maxRating: 1600,
            problemsSolved: 180,
            contestsParticipated: 21,
            easyProblemsSolved: 90,
            mediumProblemsSolved: 65,
            hardProblemsSolved: 25
          }
        }
      ]
    }
  },
  comparisons: ["codeforces", "leetcode", "codechef", "atcoder", "geeksforgeeks"].map(platform => {
    const a = {
      codeforces: { rating: 1701, maxRating: 1842, problemsSolved: 420, contestsParticipated: 86 },
      leetcode: {
        rating: 1701, maxRating: 1800, problemsSolved: 550, contestsParticipated: 40,
        easyProblemsSolved: 220, mediumProblemsSolved: 260, hardProblemsSolved: 70,
        totalSubmissions: 1500, acceptedSubmissions: 1050
      },
      codechef: { rating: 1500, maxRating: 1620, problemsSolved: 210, contestsParticipated: 22 },
      atcoder: { rating: 1320, maxRating: 1480, problemsSolved: 300, contestsParticipated: 25 },
      geeksforgeeks: {
        rating: 1450, maxRating: 1450, problemsSolved: 160, contestsParticipated: 18,
        easyProblemsSolved: 60, mediumProblemsSolved: 40, hardProblemsSolved: 20
      }
    }[platform] || null;

    const b = {
      codeforces: { rating: 1850, maxRating: 1920, problemsSolved: 380, contestsParticipated: 72 },
      codechef: { rating: 1750, maxRating: 1810, problemsSolved: 260, contestsParticipated: 30 },
      leetcode: {
        rating: 1900, maxRating: 1980, problemsSolved: 500, contestsParticipated: 58,
        easyProblemsSolved: 195, mediumProblemsSolved: 240, hardProblemsSolved: 65,
        totalSubmissions: 1320, acceptedSubmissions: 910
      },
      atcoder: { rating: 1450, maxRating: 1580, problemsSolved: 250, contestsParticipated: 15 },
      geeksforgeeks: {
        rating: 1600, maxRating: 1600, problemsSolved: 180, contestsParticipated: 21,
        easyProblemsSolved: 90, mediumProblemsSolved: 65, hardProblemsSolved: 25
      }
    }[platform] || null;

    return {
      platform,
      account1: a ? { platform, handle: "sample", currentStats: a } : null,
      account2: b ? { platform, handle: "sample", currentStats: b } : null,
      connectedByBoth: Boolean(a && b),
      metrics: [
        "rating", "maxRating", "problemsSolved", "contestsParticipated",
        "totalSubmissions", "acceptedSubmissions",
        ...(platform === "leetcode"
          ? ["easyProblemsSolved", "mediumProblemsSolved", "hardProblemsSolved", "activityCalendar.streak", "activityCalendar.totalActiveDays"]
          : platform === "geeksforgeeks"
            ? ["easyProblemsSolved", "mediumProblemsSolved", "hardProblemsSolved"]
            : [])
      ].map(key => {
        const v1 = a?.[key] ?? (key === "activityCalendar.streak" ? 8 : key === "activityCalendar.totalActiveDays" ? 160 : null);
        const v2 = b?.[key] ?? (key === "activityCalendar.streak" ? 3 : key === "activityCalendar.totalActiveDays" ? 142 : null);
        const comparable = typeof v1 === "number" && typeof v2 === "number";
        return {
          key,
          label: {
            rating: "Current rating",
            maxRating: "Maximum rating",
            problemsSolved: "Problems solved",
            contestsParticipated: "Contests participated",
            totalSubmissions: "Total submissions",
            acceptedSubmissions: "Accepted submissions",
            easyProblemsSolved: "Easy problems solved",
            mediumProblemsSolved: "Medium problems solved",
            hardProblemsSolved: "Hard problems solved",
            "activityCalendar.streak": "Current active streak (days)",
            "activityCalendar.totalActiveDays": "Total active days"
          }[key],
          value1: v1,
          value2: v2,
          comparable,
          leader: !comparable ? null : v1 === v2 ? "tie" : v1 > v2 ? "user1" : "user2",
          difference: comparable ? Math.abs(v1 - v2) : null
        };
      }),
      topicComparison: platform === "leetcode"
        ? makeDemoTopicComparisonFor(["leetcode_demo", "sample_lc"])
        : platform === "codeforces"
          ? makeDemoTopicComparisonFor(["tourist", "sample_cf"])
          : null
    };
  }),
  mixedComparison: {
    metrics: [
      { key: "problemsSolved", label: "Problems solved", value1: 1640, value2: 1570, comparable: true, leader: "user1", difference: 70 },
      { key: "contestsParticipated", label: "Contests participated", value1: 191, value2: 196, comparable: true, leader: "user2", difference: 5 },
      { key: "totalSubmissions", label: "Total submissions", value1: 1500, value2: 1320, comparable: true, leader: "user1", difference: 180 },
      { key: "acceptedSubmissions", label: "Accepted submissions", value1: 1050, value2: 910, comparable: true, leader: "user1", difference: 140 },
      { key: "accuracy", label: "Submission accuracy (%)", value1: 70, value2: 68.94, comparable: true, leader: "user1", difference: 1.06 },
      { key: "easyProblemsSolved", label: "Easy problems solved", value1: 280, value2: 285, comparable: true, leader: "user2", difference: 5 },
      { key: "mediumProblemsSolved", label: "Medium problems solved", value1: 300, value2: 305, comparable: true, leader: "user2", difference: 5 },
      { key: "hardProblemsSolved", label: "Hard problems solved", value1: 90, value2: 90, comparable: true, leader: "tie", difference: 0 }
    ],
    topicComparison: makeDemoTopicComparisonFor(["demo_developer", "sample_coder"]),
    note: "Sample combined totals. Problem counts may include duplicates; difficulty labels can vary by platform; ratings are shown separately by platform."
  }
};

function makeDemoProfileComparison(platform, handle1, handle2) {
  const profiles = [
    {
      platform,
      handle: handle1,
      stats: {
        rating: 1680,
        maxRating: 1840,
        problemsSolved: 420,
        contestsParticipated: 86,
        submissionStatsAvailable: ["codeforces", "leetcode"].includes(platform),
        totalSubmissions: ["codeforces", "leetcode"].includes(platform) ? 1240 : null,
        acceptedSubmissions: ["codeforces", "leetcode"].includes(platform) ? 810 : null,
        easyProblemsSolved: 180,
        mediumProblemsSolved: 190,
        hardProblemsSolved: 50,
        topicStats: demoTopicComparison.metrics.map(topic => ({
          name: topic.name,
          slug: topic.slug,
          solved: topic.values[0].value
        })),
        activityCalendar: { streak: 6, totalActiveDays: 140 }
      }
    },
    {
      platform,
      handle: handle2,
      stats: {
        rating: 1760,
        maxRating: 1910,
        problemsSolved: 390,
        contestsParticipated: 74,
        submissionStatsAvailable: ["codeforces", "leetcode"].includes(platform),
        totalSubmissions: ["codeforces", "leetcode"].includes(platform) ? 1080 : null,
        acceptedSubmissions: ["codeforces", "leetcode"].includes(platform) ? 730 : null,
        easyProblemsSolved: 170,
        mediumProblemsSolved: 175,
        hardProblemsSolved: 45,
        topicStats: demoTopicComparison.metrics.map(topic => ({
          name: topic.name,
          slug: topic.slug,
          solved: topic.values[1].value
        })),
        activityCalendar: { streak: 4, totalActiveDays: 128 }
      }
    }
  ];
  const metricDefinitions = [
    ["problemsSolved", "Problems solved"],
    ["contestsParticipated", "Contests participated"],
    ["totalSubmissions", "Total submissions"],
    ["acceptedSubmissions", "Accepted submissions"],
    ["accuracy", "Submission accuracy (%)"],
    ["rating", "Current rating"],
    ["maxRating", "Maximum rating"],
    ...(["leetcode", "geeksforgeeks"].includes(platform)
      ? [
          ["easyProblemsSolved", "Easy problems solved"],
          ["mediumProblemsSolved", "Medium problems solved"],
          ["hardProblemsSolved", "Hard problems solved"],
          ...(platform === "leetcode"
            ? [
                ["activityCalendar.streak", "Current active streak (days)"],
                ["activityCalendar.totalActiveDays", "Total active days"]
              ]
            : [])
        ]
      : [])
  ];
  const metrics = metricDefinitions.map(([key, label]) => {
    const values = profiles.map(profile => ({
      handle: profile.handle,
      platform,
      value: key === "accuracy"
        ? (
            profile.stats.totalSubmissions > 0 &&
            Number.isFinite(profile.stats.acceptedSubmissions)
              ? Number(((profile.stats.acceptedSubmissions / profile.stats.totalSubmissions) * 100).toFixed(2))
              : null
          )
        : key.startsWith("activityCalendar.")
          ? profile.stats.activityCalendar?.[key.split(".")[1]]
          : profile.stats[key]
    }));
    const value1 = values[0].value;
    const value2 = values[1].value;
    const comparable = typeof value1 === "number" &&
      Number.isFinite(value1) &&
      typeof value2 === "number" &&
      Number.isFinite(value2);

    return {
      metric: key,
      label,
      comparable,
      values,
      highest: comparable ? Math.max(value1, value2) : null,
      lowest: comparable ? Math.min(value1, value2) : null,
      difference: comparable ? Math.abs(value1 - value2) : null,
      leaders: !comparable
        ? []
        : value1 === value2 ? [handle1, handle2] : value1 > value2 ? [handle1] : [handle2]
    };
  });

  return {
    comparison: {
      profiles,
      samePlatform: true,
      ratingComparisonAvailable: true,
      topicComparison: ["leetcode", "codeforces"].includes(platform)
        ? makeDemoTopicComparisonFor([handle1, handle2])
        : null,
      metrics,
      note: "Illustrative same-platform profile comparison."
    },
    failedProfiles: []
  };
}

function MetricRow({ metric }) {
  const winner = metric.leader;

  return (
    <div className="grid grid-cols-[1fr_1.2fr_1fr] items-center gap-2 border-t border-slate-100 py-3">
      <div className={`text-right text-sm font-extrabold ${
        winner === "user1" ? "text-green-600" : "text-slate-700"
      }`}>
        {metric.value1 == null ? "—" : Number(metric.value1).toLocaleString("en-IN")}
        {winner === "user1" && <Crown size={13} className="ml-1 inline" />}
      </div>

      <div className="text-center">
        <p className="text-xs font-semibold text-slate-600">{metric.label}</p>
        {metric.comparable && (
          <p className="mt-1 text-[10px] text-slate-400">
            {metric.difference === 0 ? "Equal" : `Difference: ${metric.difference.toLocaleString("en-IN")}`}
          </p>
        )}
      </div>

      <div className={`text-sm font-extrabold ${
        winner === "user2" ? "text-green-600" : "text-slate-700"
      }`}>
        {metric.value2 == null ? "—" : Number(metric.value2).toLocaleString("en-IN")}
        {winner === "user2" && <Crown size={13} className="ml-1 inline" />}
      </div>
    </div>
  );
}

function TopicComparison({ comparison }) {
  const [showAllTopics, setShowAllTopics] = useState(false);
  const metrics = comparison?.metrics || [];
  if (!metrics.length) return null;

  const profiles = comparison.profiles || [];
  const taggedSolves = comparison.summary?.taggedSolves || [];
  const topicsSolved = comparison.summary?.topicsSolved || [];
  const firstProfile = profiles[0];
  const secondProfile = profiles[1];
  const getCount = (items, handle) =>
    items.find(item => item.handle === handle)?.count ?? null;

  return (
    <section className="overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-sm">
      <div className="p-5">
        <div className="flex items-center gap-2">
          <Brain size={18} className="text-violet-600" />
          <h2 className="font-extrabold text-slate-800">Topic solve comparison</h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Compare tagged solve counts, shared coverage, and the largest topic gaps.
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {[firstProfile, secondProfile].filter(Boolean).map(profile => (
            <div key={profile.handle} className="rounded-xl bg-violet-50 p-3">
              <p className="truncate text-xs font-bold text-violet-800">@{profile.handle}</p>
              <p className="mt-1 text-xs text-slate-600">
                {getCount(topicsSolved, profile.handle) ?? "—"} topics ·{" "}
                {getCount(taggedSolves, profile.handle)?.toLocaleString("en-IN") ?? "—"} tagged solves
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs font-semibold text-slate-500">
          {comparison.summary?.sharedTopics ?? 0} shared topics · {comparison.summary?.topicsCompared ?? metrics.length} topics compared
        </p>
      </div>

      <div className="space-y-4 px-5 pb-5">
        {(showAllTopics ? metrics : metrics.slice(0, 12)).map(topic => {
          const value1 = topic.values?.find(item => item.handle === firstProfile?.handle)?.value ?? null;
          const value2 = topic.values?.find(item => item.handle === secondProfile?.handle)?.value ?? null;
          const scale = Math.max(1, value1 || 0, value2 || 0);

          return (
            <div key={topic.slug} className="border-t border-slate-100 pt-3">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="truncate text-sm font-bold text-slate-700">{topic.name}</span>
                {topic.difference != null && (
                  <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                    Gap {Number(topic.difference).toLocaleString("en-IN")}
                  </span>
                )}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { handle: firstProfile?.handle, value: value1, color: "bg-sky-500" },
                  { handle: secondProfile?.handle, value: value2, color: "bg-violet-500" }
                ].map((item, index) => (
                  <div key={`${item.handle || index}:${topic.slug}`}>
                    <div className="mb-1 flex justify-between gap-2 text-[10px] text-slate-500">
                      <span className="truncate">@{item.handle || `Profile ${index + 1}`}</span>
                      <span className="font-mono">{item.value == null ? "—" : item.value.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${item.value == null ? 0 : (item.value / scale) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        {metrics.length > 12 && (
          <button
            type="button"
            onClick={() => setShowAllTopics(value => !value)}
            className="text-xs font-bold text-violet-700 hover:text-violet-900"
          >
            {showAllTopics ? "Show fewer topics" : `Show all ${metrics.length} topics`}
          </button>
        )}
      </div>

      <p className="px-5 pb-5 text-xs text-slate-400">
        {comparison.note || "Topic-tag counts may overlap; they describe coverage, not skill."}
      </p>
    </section>
  );
}

function getProfileMetricRow(metric, profiles) {
  const firstValue = metric.values?.find(item => item.handle === profiles[0]?.handle)?.value ?? null;
  const secondValue = metric.values?.find(item => item.handle === profiles[1]?.handle)?.value ?? null;
  const comparable = metric.comparable &&
    typeof firstValue === "number" &&
    typeof secondValue === "number";

  return {
    key: metric.metric || metric.key,
    label: metric.label,
    value1: firstValue,
    value2: secondValue,
    comparable,
    leader: !comparable
      ? null
      : firstValue === secondValue ? "tie" : firstValue > secondValue ? "user1" : "user2",
    difference: comparable
      ? metric.difference ?? Math.abs(firstValue - secondValue)
      : null
  };
}

function UserCard({ user, side }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-[#249dcc]">
          <UserRound size={23} />
        </div>
        <div className="min-w-0">
          <p className="truncate font-extrabold text-slate-800">{user.name}</p>
          <p className="text-sm text-[#249dcc]">@{user.username}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">Verified profiles</span>
        <span className="font-extrabold text-slate-800">{user.accounts.length}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {user.accounts.map(account => (
          <span key={account.platform} className="rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600">
            {platformNames[account.platform] || account.platform}
          </span>
        ))}
      </div>
      <span className="mt-3 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {side}
      </span>
    </div>
  );
}

export default function ComparePage() {
  const { demoMode } = useAuth();

  const [username1, setUsername1] = useState("");
  const [username2, setUsername2] = useState("");
  const [result, setResult] = useState(null);
  const [profileResult, setProfileResult] = useState(null);
  const [compareMode, setCompareMode] = useState("users");
  const [profilePlatform, setProfilePlatform] = useState("codeforces");
  const [profileHandle1, setProfileHandle1] = useState("");
  const [profileHandle2, setProfileHandle2] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCompare(event) {
    event.preventDefault();
    setError("");
    setResult(null);

    const first = username1.trim().replace(/^@/, "");
    const second = username2.trim().replace(/^@/, "");

    if (!first || !second) {
      setError("Enter both CodeAtlas usernames.");
      return;
    }

    if (first.toLowerCase() === second.toLowerCase()) {
      setError("Please enter two different CodeAtlas usernames.");
      return;
    }

    if (demoMode) {
      setResult(demoComparison);
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/compare/users", {
        username1: first,
        username2: second
      });
      setResult(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Comparison failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCompareProfiles(event) {
    event.preventDefault();
    setError("");
    setResult(null);
    setProfileResult(null);

    const first = profileHandle1.trim().replace(/^@/, "");
    const second = profileHandle2.trim().replace(/^@/, "");

    if (!first || !second) {
      setError("Enter both platform profile IDs.");
      return;
    }

    if (first.toLowerCase() === second.toLowerCase()) {
      setError("Enter two different platform profile IDs.");
      return;
    }

    if (demoMode) {
      setProfileResult(makeDemoProfileComparison(profilePlatform, first, second));
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/compare", {
        profiles: [
          { platform: profilePlatform, handle: first },
          { platform: profilePlatform, handle: second }
        ]
      }, { timeout: 90000 });
      setProfileResult(response.data);
    } catch (err) {
      const responseData = err.response?.data;
      const failures = Array.isArray(responseData?.details)
        ? responseData.details
        : [];
      const failureSummary = failures
        .map(item => `${platformNames[item.platform] || item.platform} · @${item.handle}: ${item.message}`)
        .join(" | ");

      setError([
        responseData?.message || "Profile comparison failed. Please check the IDs and try again.",
        failureSummary
      ].filter(Boolean).join(" "));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F7FAFC]">
      <header className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/dashboard" className="flex items-center gap-2.5 no-underline">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#45B6E8] text-white">
              <Code2 size={23} />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-800">
              Code<span className="text-[#45B6E8]">Atlas</span>.
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <NotificationBell demoMode={demoMode} />
            <Link to="/dashboard" className="flex items-center gap-2 text-sm font-bold text-slate-500 no-underline hover:text-[#249dcc]">
              <ArrowLeft size={16} /> Dashboard
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm font-bold text-[#249dcc]">
            <ArrowLeftRight size={17} /> DEVELOPER BATTLE
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Compare developers
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Compare CodeAtlas users across their verified accounts, or compare two profiles on the same platform.
          </p>
        </div>

        {demoMode && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Demo mode — sample data is shown for both comparison types.
          </div>
        )}

        <div className="mb-4 grid gap-2 rounded-2xl border border-slate-100 bg-white p-2 shadow-sm sm:grid-cols-2">
          {[
            ["users", "Compare CodeAtlas users"],
            ["profiles", "Compare platform profiles"]
          ].map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setCompareMode(mode);
                setError("");
              }}
              aria-pressed={compareMode === mode}
              className={`rounded-xl px-4 py-3 text-sm font-bold transition ${
                compareMode === mode
                  ? "bg-[#101827] text-sky-300"
                  : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {compareMode === "users" ? (
          <form onSubmit={handleCompare} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
          <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
            <div>
              <label className="mb-2 block text-xs font-bold text-slate-600">First CodeAtlas username</label>
              <div className="flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-[#45B6E8]">
                <span className="text-slate-400">@</span>
                <input
                  value={username1}
                  onChange={event => setUsername1(event.target.value)}
                  placeholder="e.g. praveer"
                  minLength={3}
                  maxLength={25}
                  className="w-full border-0 bg-transparent px-2 py-3 text-sm outline-none"
                />
              </div>
            </div>

            <div className="hidden h-11 w-11 items-center justify-center rounded-full bg-sky-50 text-[#249dcc] md:flex">
              <ArrowLeftRight size={20} />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-slate-600">Second CodeAtlas username</label>
              <div className="flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-[#45B6E8]">
                <span className="text-slate-400">@</span>
                <input
                  value={username2}
                  onChange={event => setUsername2(event.target.value)}
                  placeholder="e.g. coder123"
                  minLength={3}
                  maxLength={25}
                  className="w-full border-0 bg-transparent px-2 py-3 text-sm outline-none"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-600">
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#45B6E8] px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-sky-100 transition hover:bg-[#249dcc] disabled:opacity-50 sm:w-auto"
          >
            <Search size={17} />
            {loading ? "Comparing..." : "Compare developers"}
          </button>
          </form>
        ) : (
          <form onSubmit={handleCompareProfiles} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-4">
              <label htmlFor="compare-platform" className="mb-2 block text-xs font-bold text-slate-600">
                Platform
              </label>
              <select
                id="compare-platform"
                value={profilePlatform}
                onChange={event => setProfilePlatform(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 outline-none focus:border-[#45B6E8] sm:max-w-sm"
              >
                {Object.entries(platformNames).map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
              <p className="mt-2 text-xs text-slate-400">
                Both profile IDs will be looked up on this same platform; cross-platform rating comparisons are not supported.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
              <div>
                <label htmlFor="platform-profile-1" className="mb-2 block text-xs font-bold text-slate-600">
                  First platform profile ID
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-[#45B6E8]">
                  <span className="text-slate-400">@</span>
                  <input
                    id="platform-profile-1"
                    value={profileHandle1}
                    onChange={event => setProfileHandle1(event.target.value)}
                    placeholder="Enter profile ID"
                    minLength={2}
                    maxLength={100}
                    required
                    className="w-full border-0 bg-transparent px-2 py-3 text-sm outline-none"
                  />
                </div>
              </div>

              <div className="hidden h-11 w-11 items-center justify-center rounded-full bg-sky-50 text-[#249dcc] md:flex">
                <ArrowLeftRight size={20} />
              </div>

              <div>
                <label htmlFor="platform-profile-2" className="mb-2 block text-xs font-bold text-slate-600">
                  Second platform profile ID
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-[#45B6E8]">
                  <span className="text-slate-400">@</span>
                  <input
                    id="platform-profile-2"
                    value={profileHandle2}
                    onChange={event => setProfileHandle2(event.target.value)}
                    placeholder="Enter profile ID"
                    minLength={2}
                    maxLength={100}
                    required
                    className="w-full border-0 bg-transparent px-2 py-3 text-sm outline-none"
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#45B6E8] px-5 py-3.5 text-sm font-extrabold text-white shadow-md shadow-sky-100 transition hover:bg-[#249dcc] disabled:opacity-50 sm:w-auto"
            >
              <Search size={17} />
              {loading ? "Comparing..." : "Compare platform profiles"}
            </button>
          </form>
        )}

        {compareMode === "users" && result && (
          <div className="mt-8 space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <UserCard user={result.users.user1} side="Developer 1" />
              <UserCard user={result.users.user2} side="Developer 2" />
            </div>

            {result.mixedComparison?.metrics?.length > 0 && (
              <section className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
                <div className="p-5">
                  <h2 className="font-extrabold text-slate-800">Mixed platform totals</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Combined stats from all verified accounts for each CodeAtlas user. Ratings are compared only within a matching platform.
                  </p>
                </div>
                <div className="px-5 pb-4">
                  {result.mixedComparison.metrics.map(metric => (
                    <MetricRow key={metric.key} metric={metric} />
                  ))}
                </div>
                <TopicComparison comparison={result.mixedComparison.topicComparison} />
                <p className="px-5 pb-5 text-xs text-slate-400">
                  {result.mixedComparison.note}
                </p>
              </section>
            )}

            {result.comparisons
              .filter(item => item.account1 || item.account2)
              .map(item => (
              <section key={item.platform} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 p-5">
                  <div>
                    <h2 className="font-extrabold text-slate-800">
                      {platformNames[item.platform] || item.platform}
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      {item.connectedByBoth
                        ? "Both users have a verified account"
                        : item.account1 || item.account2
                          ? "Only one user has a verified account"
                          : "Neither user has a verified account"}
                    </p>
                  </div>
                  <span className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    item.connectedByBoth ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-500"
                  }`}>
                    {item.connectedByBoth ? "Comparable" : "Partial data"}
                  </span>
                </div>

                {(item.account1 || item.account2) && (
                  <div className="grid grid-cols-2 gap-3 px-5 pb-4">
                    {[item.account1, item.account2].map((account, index) => (
                      <div key={index} className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {index === 0 ? `@${result.users.user1.username}` : `@${result.users.user2.username}`}
                        </p>
                        {account ? (
                          <a href={account.profileUrl} target="_blank" rel="noreferrer" className="mt-1 block truncate text-sm font-bold text-[#249dcc]">
                            @{account.handle}
                          </a>
                        ) : (
                          <p className="mt-1 text-sm font-semibold text-slate-400">Not connected</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="px-5 pb-4">
                  {item.metrics.map(metric => (
                    <MetricRow key={metric.key} metric={metric} />
                  ))}
                </div>
                <TopicComparison comparison={item.topicComparison} />
              </section>
            ))}

            <p className="text-center text-xs text-slate-400">
              {result.note || "Sample data for demonstration only."}
            </p>
          </div>
        )}

        {compareMode === "profiles" && profileResult?.comparison && (
          <div className="mt-8 space-y-5">
            <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
              <div className="grid gap-3 p-5 sm:grid-cols-2">
                {profileResult.comparison.profiles.slice(0, 2).map((profile, index) => (
                  <div key={`${profile.platform}:${profile.handle}`} className="rounded-xl bg-slate-50 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {index === 0 ? "Profile 1" : "Profile 2"} · {platformNames[profile.platform] || profile.platform}
                    </p>
                    <p className="mt-1 font-extrabold text-slate-800">@{profile.handle}</p>
                  </div>
                ))}
              </div>
              <div className="px-5 pb-4">
                {profileResult.comparison.metrics.map(metric => (
                  <MetricRow
                    key={metric.metric}
                    metric={getProfileMetricRow(metric, profileResult.comparison.profiles)}
                  />
                ))}
              </div>
              <TopicComparison comparison={profileResult.comparison.topicComparison} />
              {profileResult.comparison.note && (
                <p className="px-5 pb-5 text-xs text-slate-400">
                  {profileResult.comparison.note}
                </p>
              )}
            </section>

            {profileResult.failedProfiles?.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                {profileResult.failedProfiles.map(item => (
                  <p key={`${item.platform}:${item.handle}`}>
                    {platformNames[item.platform] || item.platform} · @{item.handle}: {item.message}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
