import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowLeft, AlertCircle, Check, CheckCircle2, ChevronLeft, ChevronRight,
  ClipboardList, MessageSquareText, Shield, ShieldCheck, ShieldX, Star,
  Trash2, Users
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api, { getApiError } from "../lib/api";

const pageSize = 50;
const tabs = [
  { id: "users", label: "Users", icon: Users },
  { id: "issues", label: "Issue reports", icon: ClipboardList },
  { id: "reviews", label: "Ratings & reviews", icon: MessageSquareText }
];
const issueStatuses = ["all", "pending", "accepted", "rejected", "resolved"];

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function MetricCard({ label, value, icon: Icon, detail }) {
  return (
    <article className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <Icon size={19} className="text-sky-300" />
      </div>
      <p className="mt-3 text-3xl font-black text-white">{value ?? "—"}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </article>
  );
}

function Pager({ page, total, onChange }) {
  const pageCount = Math.max(1, Math.ceil((total || 0) / pageSize));
  return (
    <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
      <p className="text-xs text-slate-500">
        Page {page} of {pageCount} · {total || 0} records
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Previous page"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          disabled={page >= pageCount}
          onClick={() => onChange(page + 1)}
          className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Next page"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

function MemberTable({ members, page, title, emptyMessage, onDelete, deletingId }) {
  return (
    <div className="overflow-x-auto">
      <h3 className="mb-3 text-sm font-extrabold text-white">{title}</h3>
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-700 text-xs uppercase tracking-wide text-slate-500">
            <th className="px-3 py-3">Rank</th>
            <th className="px-3 py-3">User</th>
            <th className="px-3 py-3">Email</th>
            <th className="px-3 py-3">Verification</th>
            <th className="px-3 py-3">Role</th>
            <th className="px-3 py-3">CodeAtlas score</th>
            <th className="px-3 py-3">Joined</th>
            <th className="px-3 py-3">Action</th>
          </tr>
        </thead>
        <tbody>
          {members.map((member, index) => (
            <tr key={member._id} className="border-b border-slate-800/80 last:border-0">
              <td className="px-3 py-4 font-bold text-slate-500">
                {(page - 1) * pageSize + index + 1}
              </td>
              <td className="px-3 py-4">
                <p className="font-bold text-white">{member.name}</p>
                <p className="text-xs text-slate-500">@{member.username}</p>
              </td>
              <td className="px-3 py-4 text-slate-300">{member.email}</td>
              <td className="px-3 py-4">
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  member.isEmailVerified
                    ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                    : "border-amber-400/30 bg-amber-400/10 text-amber-200"
                }`}>
                  {member.isEmailVerified ? <ShieldCheck size={13} /> : <ShieldX size={13} />}
                  {member.isEmailVerified ? "Verified" : "Unverified"}
                </span>
              </td>
              <td className="px-3 py-4">
                <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  member.role === "admin"
                    ? "border-violet-400/30 bg-violet-400/10 text-violet-200"
                    : "border-slate-700 bg-slate-800 text-slate-400"
                }`}>{member.role || "user"}</span>
              </td>
              <td className="px-3 py-4">
                <span className="font-black text-emerald-300">
                  {member.codeAtlasScore == null ? "—" : Number(member.codeAtlasScore).toFixed(1)}
                </span>
                {member.codeAtlasScore != null && <span className="ml-1 text-xs text-slate-600">/ 1000</span>}
                {member.scoreBreakdown?.platformScores?.length > 0 && (
                  <p className="mt-1 max-w-[190px] text-[10px] leading-4 text-slate-500">
                    {member.scoreBreakdown.platformScores.map(item =>
                      `${item.platform}: ${item.score == null ? "—" : Number(item.score).toFixed(0)}`
                    ).join(" · ")}
                  </p>
                )}
              </td>
              <td className="px-3 py-4 text-xs text-slate-500">{formatDate(member.createdAt)}</td>
              <td className="px-3 py-4">
                {member.role !== "admin" && (
                  <button type="button" onClick={() => onDelete(member)}
                    disabled={deletingId === member._id}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-400/20 px-2.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-400/10 disabled:opacity-50">
                    <Trash2 size={13} />
                    {deletingId === member._id ? "Deleting..." : "Delete"}
                  </button>
                )}
              </td>
            </tr>
          ))}
          {!members.length && (
            <tr><td colSpan="8" className="px-3 py-10 text-center text-slate-500">{emptyMessage}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { user, sessionLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("users");
  const [issueFilter, setIssueFilter] = useState("all");
  const [pages, setPages] = useState({ users: 1, unverifiedUsers: 1, issues: 1, reviews: 1 });
  const [overview, setOverview] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [issues, setIssues] = useState([]);
  const [reviewTotal, setReviewTotal] = useState(0);
  const [issueTotal, setIssueTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [deletingUserId, setDeletingUserId] = useState("");
  const [notes, setNotes] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async (fromEffect = false) => {
    if (user?.role !== "admin") return;
    if (!fromEffect) {
      setLoading(true);
      setError("");
    }
    try {
      const [overviewResponse, reviewsResponse, issuesResponse] = await Promise.all([
        api.get("/admin/overview", {
          params: {
            page: pages.users,
            unverifiedPage: pages.unverifiedUsers,
            limit: pageSize
          }
        }),
        api.get("/admin/reviews", {
          params: { page: pages.reviews, limit: pageSize }
        }),
        api.get("/admin/issues", {
          params: {
            page: pages.issues,
            limit: pageSize,
            status: issueFilter
          }
        })
      ]);
      setOverview(overviewResponse.data);
      setReviews(reviewsResponse.data?.reviews || []);
      setReviewTotal(reviewsResponse.data?.total || 0);
      setIssues(issuesResponse.data?.issues || []);
      setIssueTotal(issuesResponse.data?.total || 0);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [user?.role, pages, issueFilter]);

  useEffect(() => {
    loadData(true);
  }, [loadData]);

  async function updateIssue(issue, status) {
    setError("");
    setSuccess("");
    setUpdatingId(issue._id);
    try {
      const { data } = await api.patch(`/admin/issues/${issue._id}`, {
        status,
        ...(notes[issue._id]?.trim()
          ? { adminNote: notes[issue._id].trim() }
          : {})
      });
      setIssues(previous => previous.map(item =>
        item._id === issue._id ? (data.issue || { ...item, status }) : item
      ));
      setSuccess(`Issue ${status === "accepted" ? "accepted" : status === "rejected" ? "rejected" : "marked resolved"}. The user has been notified.`);
      setNotes(previous => ({ ...previous, [issue._id]: "" }));
      await loadData();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setUpdatingId("");
    }
  }

  async function deleteMember(member) {
    if (!window.confirm(`Permanently delete ${member.name}'s account and associated data?`)) return;
    setError("");
    setSuccess("");
    setDeletingUserId(member._id);
    try {
      const { data } = await api.delete(`/admin/users/${member._id}`);
      setSuccess(data.message || "User deleted.");
      await loadData();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setDeletingUserId("");
    }
  }

  function changePage(key, page) {
    setPages(previous => ({ ...previous, [key]: page }));
  }

  if (sessionLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#070B12] text-slate-300">
        Loading your admin session...
      </main>
    );
  }
  if (!user || user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  const summary = overview?.summary || {};
  const users = overview?.users || [];
  return (
    <main className="min-h-screen bg-[#070B12] px-4 py-8 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard"
              className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-sky-300 no-underline hover:text-emerald-300"
            >
              <ArrowLeft size={16} /> Back to CodeAtlas
            </Link>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">
              <Shield size={15} /> Administration
            </p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
              Admin dashboard
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              User rankings, community feedback, and issue triage.
            </p>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-right">
            <p className="text-sm font-bold">{user.name}</p>
            <p className="text-xs text-slate-400">{user.email}</p>
          </div>
        </header>

        {(error || success) && (
          <div className={`mb-6 flex items-start gap-2 rounded-xl border p-4 text-sm ${
            error
              ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
              : "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
          }`}>
            {error ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
            <span>{error || success}</span>
          </div>
        )}

        <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
          <MetricCard label="Registered users" value={summary.totalUsers} icon={Users} detail="All CodeAtlas accounts" />
          <MetricCard label="Verified users" value={summary.verifiedUsers} icon={ShieldCheck} detail="Email addresses verified" />
          <MetricCard label="Unverified users" value={summary.unverifiedUsers} icon={ShieldX} detail="Awaiting email verification" />
          <MetricCard label="Average rating" value={summary.averageRating == null ? "—" : `${Number(summary.averageRating).toFixed(1)} / 5`} icon={Star} detail={`${summary.totalReviews || 0} submitted reviews`} />
          <MetricCard label="Issue reports" value={summary.totalIssues} icon={ClipboardList} detail="All user-submitted reports" />
          <MetricCard label="Pending issues" value={summary.pendingIssues} icon={MessageSquareText} detail="Waiting for admin review" />
        </section>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <nav className="flex flex-wrap gap-2" aria-label="Admin sections">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-pressed={activeTab === id}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                  activeTab === id
                    ? "border-sky-400/50 bg-sky-400/10 text-sky-200"
                    : "border-slate-700 bg-slate-900/70 text-slate-400 hover:text-white"
                }`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </nav>
          {activeTab === "issues" && (
            <label className="flex items-center gap-2 text-xs text-slate-400">
              Status
              <select
                value={issueFilter}
                onChange={event => {
                  setIssueFilter(event.target.value);
                  setPages(previous => ({ ...previous, issues: 1 }));
                }}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200"
              >
                {issueStatuses.map(status => (
                  <option key={status} value={status}>{status === "all" ? "All statuses" : status}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        <section className="rounded-2xl border border-slate-700 bg-slate-900/70 p-4 shadow-xl shadow-black/20 sm:p-6">
          {loading ? (
            <div className="py-16 text-center text-sm text-slate-400">Loading admin data...</div>
          ) : activeTab === "users" ? (
            <>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold">CodeAtlas members</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Ranked by verified cross-platform performance score.
                  </p>
                </div>
                <div className="max-w-2xl rounded-xl border border-sky-400/20 bg-sky-400/5 p-3 text-xs leading-5 text-sky-100/80">
                  Score (0–1000): verified profiles only; difficulty-adjusted solving (30%), platform-normalized current/peak rating (25%), contests (15%), accuracy (10%), activity (10%), and rank (10%). Missing metrics are excluded and weights renormalized. Distinct platform scores are averaged.
                </div>
              </div>
              <div className="space-y-8">
                <section>
                  <MemberTable
                    members={users}
                    page={pages.users}
                    title={`Verified users (${overview?.verifiedTotal || 0})`}
                    emptyMessage="No verified users found."
                    onDelete={deleteMember}
                    deletingId={deletingUserId}
                  />
                  <Pager
                    page={pages.users}
                    total={overview?.verifiedTotal || 0}
                    onChange={value => changePage("users", value)}
                  />
                </section>
                <section className="border-t border-slate-700 pt-6">
                  <MemberTable
                    members={overview?.unverifiedUsers || []}
                    page={pages.unverifiedUsers}
                    title={`Unverified users (${overview?.unverifiedTotal || 0})`}
                    emptyMessage="No unverified users found."
                    onDelete={deleteMember}
                    deletingId={deletingUserId}
                  />
                  <Pager
                    page={pages.unverifiedUsers}
                    total={overview?.unverifiedTotal || 0}
                    onChange={value => changePage("unverifiedUsers", value)}
                  />
                </section>
              </div>
            </>
          ) : activeTab === "reviews" ? (
            <>
              <h2 className="mb-4 text-lg font-extrabold">User ratings & reviews</h2>
              <div className="space-y-3">
                {reviews.map(review => (
                  <article key={review._id} className="rounded-xl border border-slate-700/80 bg-slate-950/40 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-bold">{review.user?.name || "CodeAtlas user"}</p>
                        <p className="text-xs text-slate-400">{review.user?.email}</p>
                      </div>
                      <div className="flex items-center gap-1 text-amber-300" aria-label={`${review.rating} out of 5 stars`}>
                        {Array.from({ length: 5 }, (_, index) => (
                          <Star key={index} size={15} fill={index < review.rating ? "currentColor" : "none"} />
                        ))}
                        <span className="ml-1 text-xs font-bold">{review.rating}/5</span>
                      </div>
                    </div>
                    {review.review && (
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-300">{review.review}</p>
                    )}
                    <p className="mt-3 text-[11px] text-slate-600">{formatDate(review.createdAt)}</p>
                  </article>
                ))}
                {!reviews.length && <p className="py-12 text-center text-sm text-slate-500">No reviews have been submitted yet.</p>}
              </div>
              <Pager page={pages.reviews} total={reviewTotal} onChange={value => changePage("reviews", value)} />
            </>
          ) : (
            <>
              <h2 className="mb-4 text-lg font-extrabold">Platform issue reports</h2>
              <div className="space-y-4">
                {issues.map(issue => (
                  <article key={issue._id} className="rounded-xl border border-slate-700/80 bg-slate-950/40 p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-bold text-white">{issue.title}</h3>
                        <p className="mt-1 text-xs text-slate-400">
                          {issue.user?.name} · {issue.user?.email} · {issue.platform || "General"}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600">Submitted {formatDate(issue.createdAt)}</p>
                      </div>
                      <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-bold capitalize text-slate-300">
                        {issue.status}
                      </span>
                    </div>
                    <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-300">{issue.description}</p>
                    {issue.adminNote && (
                      <p className="mt-3 rounded-lg bg-slate-800/70 p-3 text-sm text-slate-300">
                        <strong>Previous admin update:</strong> {issue.adminNote}
                      </p>
                    )}
                    {issue.status !== "resolved" && issue.status !== "rejected" && (
                      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
                        <label className="sr-only" htmlFor={`note-${issue._id}`}>Admin update for {issue.title}</label>
                        <input
                          id={`note-${issue._id}`}
                          value={notes[issue._id] || ""}
                          onChange={event => setNotes(previous => ({ ...previous, [issue._id]: event.target.value }))}
                          maxLength={500}
                          placeholder="Optional update for the user"
                          className="min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-sky-400"
                        />
                        <div className="flex flex-wrap gap-2">
                          {issue.status === "pending" && (
                            <>
                              <button
                                type="button"
                                disabled={updatingId === issue._id}
                                onClick={() => updateIssue(issue, "accepted")}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 px-3 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 disabled:opacity-50"
                              >
                                <Check size={14} /> Accept
                              </button>
                              <button
                                type="button"
                                disabled={updatingId === issue._id}
                                onClick={() => updateIssue(issue, "rejected")}
                                className="rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {issue.status === "accepted" && (
                            <button
                              type="button"
                              disabled={updatingId === issue._id}
                              onClick={() => updateIssue(issue, "resolved")}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
                            >
                              <CheckCircle2 size={14} /> Mark solved
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                ))}
                {!issues.length && <p className="py-12 text-center text-sm text-slate-500">No issue reports match this filter.</p>}
              </div>
              <Pager page={pages.issues} total={issueTotal} onChange={value => changePage("issues", value)} />
            </>
          )}
        </section>
      </div>
    </main>
  );
}
