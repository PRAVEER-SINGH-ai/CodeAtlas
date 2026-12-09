import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, AlertCircle, CheckCircle2, MessageSquareText, Send, Star
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api, { getApiError } from "../lib/api";

const platforms = [
  ["other", "General / other"],
  ["codeforces", "Codeforces"],
  ["leetcode", "LeetCode"],
  ["codechef", "CodeChef"],
  ["atcoder", "AtCoder"],
  ["geeksforgeeks", "GeeksforGeeks"]
];

const statusStyles = {
  pending: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  accepted: "border-sky-400/30 bg-sky-400/10 text-sky-200",
  rejected: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  resolved: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
};

function formatDate(value) {
  if (!value) return "Recently";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Recently" : date.toLocaleDateString();
}

export default function FeedbackPage() {
  const { user, demoMode } = useAuth();
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [issueTitle, setIssueTitle] = useState("");
  const [platform, setPlatform] = useState("general");
  const [description, setDescription] = useState("");
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(!demoMode);
  const [savingReview, setSavingReview] = useState(false);
  const [sendingIssue, setSendingIssue] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadFeedback = useCallback(async (fromEffect = false) => {
    if (demoMode) {
      return;
    }

    if (!fromEffect) {
      setLoading(true);
      setError("");
    }
    try {
      const [reviewResponse, issueResponse] = await Promise.all([
        api.get("/feedback/reviews/mine"),
        api.get("/feedback/issues/mine")
      ]);
      const review = reviewResponse.data?.review;
      if (review) {
        setRating(review.rating || 5);
        setReviewText(review.review || "");
      }
      setIssues(issueResponse.data?.issues || []);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [demoMode]);

  useEffect(() => {
    loadFeedback(true);
  }, [loadFeedback]);

  async function submitReview(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSavingReview(true);
    try {
      await api.post("/feedback/reviews", {
        rating,
        review: reviewText.trim()
      });
      setSuccess("Thanks — your rating and review have been saved.");
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSavingReview(false);
    }
  }

  async function submitIssue(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSendingIssue(true);
    try {
      const { data } = await api.post("/feedback/issues", {
        title: issueTitle.trim(),
        platform,
        description: description.trim()
      });
      setIssues(previous => [data.issue, ...previous].filter(Boolean));
      setIssueTitle("");
      setDescription("");
      setSuccess("Your issue was submitted. Its status is now pending.");
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSendingIssue(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#070B12] px-4 py-8 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/dashboard"
              className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-sky-300 no-underline hover:text-emerald-300"
            >
              <ArrowLeft size={16} /> Back to dashboard
            </Link>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">
              CodeAtlas support
            </p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
              Help us make it better
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Rate your experience or send an issue directly to the CodeAtlas team.
            </p>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-right">
            <p className="text-sm font-bold">{user?.name || "Developer"}</p>
            <p className="text-xs text-slate-400">{user?.email}</p>
          </div>
        </header>

        {demoMode && (
          <div className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">
            Sign in to submit feedback and track your issue reports.
          </div>
        )}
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

        <div className="grid gap-6 lg:grid-cols-2">
          <form
            id="review"
            onSubmit={submitReview}
            className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 shadow-xl shadow-black/20 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-400/10 p-3 text-amber-300">
                <Star size={20} />
              </div>
              <div>
                <h2 className="text-lg font-extrabold">Rate CodeAtlas</h2>
                <p className="text-xs text-slate-400">Your honest feedback helps us improve.</p>
              </div>
            </div>
            <fieldset className="mt-6" disabled={demoMode || savingReview}>
              <legend className="mb-2 text-sm font-semibold text-slate-300">
                Your rating
              </legend>
              <div className="flex items-center gap-1" role="group" aria-label="Rating from 1 to 5 stars">
                {[1, 2, 3, 4, 5].map(value => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    aria-label={`${value} star${value === 1 ? "" : "s"}`}
                    aria-pressed={rating === value}
                    className="rounded-lg p-2 text-amber-300 transition hover:bg-amber-300/10 disabled:cursor-not-allowed"
                  >
                    <Star size={25} fill={value <= rating ? "currentColor" : "none"} />
                  </button>
                ))}
                <span className="ml-2 text-sm font-bold text-amber-200">{rating}/5</span>
              </div>
              <label htmlFor="review" className="mt-5 block text-sm font-semibold text-slate-300">
                Review
              </label>
              <textarea
                id="review"
                value={reviewText}
                onChange={event => setReviewText(event.target.value)}
                minLength={1}
                maxLength={1000}
                rows={5}
                required
                placeholder="What works well? What could we improve?"
                className="mt-2 w-full resize-y rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-sky-400"
              />
              <p className="mt-1 text-right text-xs text-slate-500">{reviewText.length}/1000</p>
              <button
                type="submit"
                disabled={demoMode || savingReview}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-3 text-sm font-extrabold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Star size={16} /> {savingReview ? "Saving..." : "Save rating"}
              </button>
            </fieldset>
          </form>

          <form
            id="issue"
            onSubmit={submitIssue}
            className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 shadow-xl shadow-black/20 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-sky-400/10 p-3 text-sky-300">
                <MessageSquareText size={20} />
              </div>
              <div>
                <h2 className="text-lg font-extrabold">Report a problem</h2>
                <p className="text-xs text-slate-400">The support team will review your report.</p>
              </div>
            </div>
            <fieldset className="mt-6 space-y-4" disabled={demoMode || sendingIssue}>
              <div>
                <label htmlFor="issue-title" className="text-sm font-semibold text-slate-300">
                  Short title
                </label>
                <input
                  id="issue-title"
                  value={issueTitle}
                  onChange={event => setIssueTitle(event.target.value)}
                  minLength={4}
                  maxLength={120}
                  required
                  placeholder="What went wrong?"
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-sky-400"
                />
              </div>
              <div>
                <label htmlFor="issue-platform" className="text-sm font-semibold text-slate-300">
                  Affected area
                </label>
                <select
                  id="issue-platform"
                  value={platform}
                  onChange={event => setPlatform(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 outline-none focus:border-sky-400"
                >
                  {platforms.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="issue-description" className="text-sm font-semibold text-slate-300">
                  Details
                </label>
                <textarea
                  id="issue-description"
                  value={description}
                  onChange={event => setDescription(event.target.value)}
                  minLength={10}
                  maxLength={3000}
                  rows={4}
                  required
                  placeholder="Tell us what happened and how we can reproduce it."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-sky-400"
                />
                <p className="mt-1 text-right text-xs text-slate-500">{description.length}/3000</p>
              </div>
              <button
                type="submit"
                disabled={demoMode || sendingIssue}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-4 py-3 text-sm font-extrabold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={16} /> {sendingIssue ? "Submitting..." : "Submit issue"}
              </button>
            </fieldset>
          </form>
        </div>

        <section className="mt-8 rounded-2xl border border-slate-700 bg-slate-900/80 p-5 shadow-xl shadow-black/20 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">Your issue reports</h2>
              <p className="mt-1 text-xs text-slate-400">
                We’ll notify you when an admin updates a report.
              </p>
            </div>
            <button
              type="button"
              onClick={loadFeedback}
              disabled={loading || demoMode}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800 disabled:opacity-50"
            >
              Refresh
            </button>
          </div>
          {loading ? (
            <p className="py-10 text-center text-sm text-slate-400">Loading your reports...</p>
          ) : issues.length ? (
            <div className="mt-5 space-y-3">
              {issues.map(issue => (
                <article key={issue._id} className="rounded-xl border border-slate-700/80 bg-slate-950/40 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-bold">{issue.title}</h3>
                      <p className="mt-1 text-xs text-slate-400">
                        {issue.platform || "General"} · Submitted {formatDate(issue.createdAt)}
                      </p>
                    </div>
                    <span className={`rounded-full border px-3 py-1 text-xs font-bold capitalize ${
                      statusStyles[issue.status] || statusStyles.pending
                    }`}>
                      {issue.status || "pending"}
                    </span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-300">{issue.description}</p>
                  {issue.status === "accepted" && (
                    <p className="mt-2 text-xs font-semibold text-sky-200">
                      The CodeAtlas team has accepted this report and is working on it.
                    </p>
                  )}
                  {issue.adminNote && (
                    <p className="mt-3 rounded-lg border border-sky-400/20 bg-sky-400/5 p-3 text-sm text-sky-100">
                      <strong>Admin update:</strong> {issue.adminNote}
                    </p>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-slate-500">
              {demoMode ? "Sign in to see reports." : "You haven’t submitted any issues yet."}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
