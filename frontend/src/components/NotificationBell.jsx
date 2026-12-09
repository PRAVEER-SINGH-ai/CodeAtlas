import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell, Check, CheckCheck, ExternalLink, RefreshCw,
  Trash2, Trophy, Sparkles, Info, Activity, X, MessageSquareText
} from "lucide-react";
import api, { getApiError } from "../lib/api";

const DEMO_NOTIFICATIONS = [
  {
    _id: "demo-notif-1",
    type: "contest_reminder",
    title: "Contest reminder",
    message: "Codeforces Round (Div. 2) starts in 2 hours. Keep your template ready!",
    data: {
      platform: "codeforces",
      contestUrl: "https://codeforces.com/contests"
    },
    readAt: null,
    createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString()
  },
  {
    _id: "demo-notif-2",
    type: "achievement",
    title: "LeetCode milestone synced",
    message: "Your synced LeetCode profile crossed 850 solved problems.",
    data: {},
    readAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString()
  }
];

function formatTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function TypeBadge({ type }) {
  if (type === "contest_reminder") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
        <Trophy size={15} />
      </span>
    );
  }
  if (type === "achievement") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300">
        <Sparkles size={15} />
      </span>
    );
  }
  if (type === "account_sync") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300">
        <Activity size={15} />
      </span>
    );
  }
  if (type === "feedback_update") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
        <MessageSquareText size={15} />
      </span>
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-700/60 text-slate-300">
      <Info size={15} />
    </span>
  );
}

export default function NotificationBell({ demoMode = false }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const containerRef = useRef(null);

  const loadUnreadCount = useCallback(async () => {
    if (demoMode) {
      setNotifications(prev => {
        const list = prev.length ? prev : DEMO_NOTIFICATIONS;
        setUnreadCount(list.filter(n => !n.readAt).length);
        return list;
      });
      return;
    }

    try {
      const { data } = await api.get("/notifications/unread-count");
      setUnreadCount(Number(data?.unreadCount) || 0);
    } catch {
      // Non-blocking background count poll
    }
  }, [demoMode]);

  const loadNotifications = useCallback(async () => {
    if (demoMode) {
      setNotifications(prev => (prev.length ? prev : DEMO_NOTIFICATIONS));
      return;
    }

    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/notifications", {
        params: {
          limit: 20,
          ...(onlyUnread ? { unread: "true" } : {})
        }
      });
      const list = data?.notifications || [];
      setNotifications(list);
      if (!onlyUnread) {
        setUnreadCount(list.filter(item => !item.readAt).length);
      }
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [demoMode, onlyUnread]);

  useEffect(() => {
    loadUnreadCount();
    if (demoMode) return undefined;

    const timer = setInterval(loadUnreadCount, 60000);
    return () => clearInterval(timer);
  }, [demoMode, loadUnreadCount]);

  useEffect(() => {
    if (open) {
      loadNotifications();
    }
  }, [open, loadNotifications]);

  useEffect(() => {
    if (!open) return undefined;

    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  async function handleMarkAsRead(id) {
    if (demoMode) {
      setNotifications(prev => {
        const next = prev.map(n =>
          n._id === id && !n.readAt ? { ...n, readAt: new Date().toISOString() } : n
        );
        setUnreadCount(next.filter(n => !n.readAt).length);
        return next;
      });
      return;
    }

    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => (n._id === id ? { ...n, readAt: n.readAt || new Date().toISOString() } : n))
      );
      setUnreadCount(c => Math.max(0, c - 1));
    } catch (err) {
      setError(getApiError(err));
    }
  }

  async function handleMarkAllRead() {
    if (demoMode) {
      const now = new Date().toISOString();
      setNotifications(prev => prev.map(n => ({ ...n, readAt: n.readAt || now })));
      setUnreadCount(0);
      return;
    }

    try {
      await api.patch("/notifications/read-all");
      const now = new Date().toISOString();
      setNotifications(prev => prev.map(n => ({ ...n, readAt: n.readAt || now })));
      setUnreadCount(0);
    } catch (err) {
      setError(getApiError(err));
    }
  }

  async function handleDelete(id, wasUnread) {
    if (demoMode) {
      setNotifications(prev => {
        const next = prev.filter(n => n._id !== id);
        setUnreadCount(next.filter(n => !n.readAt).length);
        return next;
      });
      return;
    }

    try {
      await api.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n._id !== id));
      if (wasUnread) {
        setUnreadCount(c => Math.max(0, c - 1));
      }
    } catch (err) {
      setError(getApiError(err));
    }
  }

  const visibleList = onlyUnread
    ? notifications.filter(item => !item.readAt)
    : notifications;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-label="Open notifications"
        aria-expanded={open}
        className="relative flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-slate-600 transition hover:bg-slate-50 hover:text-[#249dcc]"
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex min-w-[19px] items-center justify-center rounded-full bg-rose-500 px-1 py-0.5 text-[10px] font-extrabold leading-none text-white shadow">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications inbox"
          className="absolute right-0 z-50 mt-2 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-700 bg-[#0B1220] text-slate-100 shadow-2xl sm:w-[390px]"
        >
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
            <div className="flex items-center gap-2">
              <Bell size={15} className="text-sky-300" />
              <h3 className="text-sm font-bold text-slate-100">Notifications</h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={loadNotifications}
                disabled={loading}
                title="Refresh notifications"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-sky-300 disabled:opacity-50"
              >
                <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#0F1726] px-4 py-2 text-xs">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setOnlyUnread(false)}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  !onlyUnread
                    ? "bg-sky-500/20 text-sky-300"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setOnlyUnread(true)}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  onlyUnread
                    ? "bg-sky-500/20 text-sky-300"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Unread
              </button>
            </div>

            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1 font-semibold text-sky-300 transition hover:text-sky-200 disabled:opacity-40"
            >
              <CheckCheck size={13} />
              Mark all read
            </button>
          </div>

          {demoMode && (
            <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-[11px] text-amber-200">
              Demo mode: showing sample notifications locally.
            </div>
          )}

          {error && (
            <div className="border-b border-rose-500/20 bg-rose-500/10 px-4 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="max-h-[360px] divide-y divide-slate-800/80 overflow-y-auto">
            {loading && !visibleList.length ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Loading notifications...
              </div>
            ) : visibleList.length ? (
              visibleList.map(item => {
                const isUnread = !item.readAt;
                return (
                  <div
                    key={item._id}
                    className={`flex gap-3 px-4 py-3 transition ${
                      isUnread ? "bg-sky-500/[0.06]" : "bg-transparent"
                    }`}
                  >
                    <TypeBadge type={item.type} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-100">
                          {item.title}
                        </p>
                        {isUnread && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-sky-400" />
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {item.message}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span>{formatTime(item.createdAt)}</span>
                        <div className="flex items-center gap-2">
                          {item.data?.contestUrl && (
                            <a
                              href={item.data.contestUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:underline"
                            >
                              Open <ExternalLink size={11} />
                            </a>
                          )}
                          {item.type === "feedback_update" && (
                            <a
                              href="/feedback"
                              className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:underline"
                            >
                              View report
                            </a>
                          )}
                          {isUnread && (
                            <button
                              type="button"
                              onClick={() => handleMarkAsRead(item._id)}
                              title="Mark as read"
                              className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:text-emerald-200"
                            >
                              <Check size={12} /> Read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(item._id, isUnread)}
                            title="Delete notification"
                            className="text-slate-500 transition hover:text-rose-300"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="px-4 py-10 text-center text-xs text-slate-400">
                {onlyUnread
                  ? "No unread notifications."
                  : "You're all caught up. Contest reminders and sync alerts will appear here."}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
