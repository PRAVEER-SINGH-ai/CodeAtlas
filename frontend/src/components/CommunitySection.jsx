import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle, LoaderCircle, Search, UserMinus, UserPlus, Users
} from "lucide-react";
import api, { getApiError } from "../lib/api";

const sections = [
  { id: "find", label: "Search users", icon: Search },
  { id: "following", label: "Following", icon: UserPlus },
  { id: "followers", label: "Followers", icon: Users }
];

function PersonCard({ person, action, busy }) {
  return (
    <article className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white p-4">
      <div className="min-w-0">
        <Link
          to={`/users/${encodeURIComponent(person.username)}`}
          className="font-bold text-slate-800 no-underline hover:text-sky-600"
        >
          {person.name}
        </Link>
        <p className="text-xs text-slate-400">@{person.username}</p>
        {person.about && (
          <p className="mt-2 line-clamp-2 text-sm text-slate-500">{person.about}</p>
        )}
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={action}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 disabled:opacity-50"
      >
        {busy ? <LoaderCircle size={14} className="animate-spin" /> :
          person.isFollowing ? <UserMinus size={14} /> : <UserPlus size={14} />}
        {person.isFollowing ? "Unfollow" : "Follow"}
      </button>
    </article>
  );
}

export default function CommunitySection({ demoMode, profile, onFollowChange }) {
  const [section, setSection] = useState("find");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [connections, setConnections] = useState([]);
  const [page, setPage] = useState(1);
  const [connectionTotal, setConnectionTotal] = useState(0);
  const [searching, setSearching] = useState(false);
  const [busyUserId, setBusyUserId] = useState("");
  const [loadingConnections, setLoadingConnections] = useState(false);
  const [error, setError] = useState("");

  const loadConnections = useCallback(async () => {
    if (demoMode || section === "find") return;
    setLoadingConnections(true);
    setError("");
    try {
      const { data } = await api.get(`/users/${section}`, { params: { page } });
      setConnections(data.users || []);
      setConnectionTotal(data.total || 0);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoadingConnections(false);
    }
  }, [demoMode, page, section]);

  useEffect(() => {
    loadConnections();
  }, [loadConnections]);

  async function searchUsers(event) {
    event.preventDefault();
    if (query.trim().length < 2) {
      setError("Enter at least 2 characters to search for CodeAtlas users.");
      return;
    }
    setError("");
    setSearching(true);
    try {
      const { data } = await api.get("/users/search", {
        params: { query: query.trim() }
      });
      setResults(data.users || []);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSearching(false);
    }
  }

  async function toggleFollow(person) {
    setError("");
    setBusyUserId(person._id);
    const shouldFollow = !person.isFollowing;
    try {
      if (shouldFollow) {
        await api.post(`/users/${person._id}/follow`);
      } else {
        await api.delete(`/users/${person._id}/follow`);
      }
      const update = user => user._id === person._id
        ? { ...user, isFollowing: shouldFollow }
        : user;
      setResults(previous => previous.map(update));
      setConnections(previous => section === "following" && !shouldFollow
        ? previous.filter(user => user._id !== person._id)
        : previous.map(update));
      onFollowChange(shouldFollow ? 1 : -1);
      if (section !== "find") await loadConnections();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusyUserId("");
    }
  }

  const currentPeople = section === "find" ? results : connections;
  const totalPages = Math.max(1, Math.ceil(connectionTotal / 30));

  return (
    <section className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm" aria-label="Community">
        <p className="px-3 py-2 text-xs font-bold uppercase tracking-wide text-slate-400">Community</p>
        {sections.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setSection(id);
              setPage(1);
              setError("");
            }}
            aria-current={section === id ? "page" : undefined}
            className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold transition ${
              section === id ? "bg-sky-50 text-sky-700" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Icon size={17} /> {label}
            {id === "following" && <span className="ml-auto text-xs">{profile?.followingCount || 0}</span>}
            {id === "followers" && <span className="ml-auto text-xs">{profile?.followersCount || 0}</span>}
          </button>
        ))}
      </nav>

      <div className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50 p-4 shadow-sm sm:p-5">
        <div className="mb-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            {sections.find(item => item.id === section)?.label}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {section === "find" ? "Search for people and follow their coding journey." :
              section === "following" ? "CodeAtlas users you follow." : "CodeAtlas users following you."}
          </p>
        </div>
        {section === "find" && !demoMode && (
          <form onSubmit={searchUsers} className="mb-4 flex gap-2">
            <label className="sr-only" htmlFor="community-search">Search CodeAtlas users</label>
            <input
              id="community-search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              maxLength={25}
              placeholder="Search by name or username"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              {searching ? <LoaderCircle size={16} className="animate-spin" /> : <Search size={16} />}
              <span className="hidden sm:inline">Search</span>
            </button>
          </form>
        )}

        {error && (
          <div role="alert" className="mb-4 flex items-center gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {demoMode ? (
          <p className="py-8 text-center text-sm text-slate-500">Sign in to search, follow users, and see your connections.</p>
        ) : loadingConnections && section !== "find" ? (
          <div className="py-10 text-center text-sm text-slate-500">
            <LoaderCircle className="mx-auto mb-2 animate-spin" size={20} /> Loading users...
          </div>
        ) : currentPeople.length ? (
          <div className="space-y-2">
            {currentPeople.map(person => (
              <PersonCard
                key={person._id}
                person={person}
                action={() => toggleFollow(person)}
                busy={busyUserId === person._id}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">
            {section === "find" ? "Search by name or username to find people." :
              section === "following" ? "You are not following anyone yet." : "You do not have any followers yet."}
          </p>
        )}
        {section !== "find" && !demoMode && connectionTotal > 30 && (
          <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
            <span>Page {page} of {totalPages} · {connectionTotal} users</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 disabled:opacity-40">Previous</button>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage(value => value + 1)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
