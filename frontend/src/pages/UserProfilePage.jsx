import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, CheckCircle2, LoaderCircle, LogOut, ShieldCheck,
  UserMinus, UserPlus
} from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";
import api, { getApiError } from "../lib/api";
import { useAuth } from "../context/AuthContext";

const publicMetrics = [
  ["problemsSolved", "Problems solved"],
  ["rating", "Current rating"],
  ["maxRating", "Peak rating"],
  ["contestsParticipated", "Contests"],
  ["globalRank", "Global rank"],
  ["accuracy", "Accuracy", true]
];

function metricValue(value, percent = false) {
  if (value === undefined || value === null) return "—";
  return `${Number(value).toLocaleString()}${percent ? "%" : ""}`;
}

function PublicConnections({ username, type, page, onPageChange }) {
  const [result, setResult] = useState({ username: "", type: "", page: 0, loading: true, users: [], total: 0 });

  useEffect(() => {
    let active = true;
    api.get(`/users/${encodeURIComponent(username)}/${type}`, { params: { page } })
      .then(({ data }) => {
        if (active) {
          setResult({
            username,
            type,
            page,
            loading: false,
            users: data.users || [],
            total: data.total || 0
          });
        }
      })
      .catch(requestError => {
        if (active) {
          setResult({
            username,
            type,
            page,
            loading: false,
            users: [],
            total: 0,
            error: getApiError(requestError)
          });
        }
      });
    return () => { active = false; };
  }, [page, type, username]);

  const isCurrentResult = result.username === username &&
    result.type === type && result.page === page;
  const totalPages = Math.max(1, Math.ceil((result.total || 0) / 30));

  return (
    <section className="mt-6 rounded-2xl border border-slate-700 bg-slate-900/80 p-5">
      <h2 className="text-lg font-extrabold capitalize">{type}</h2>
      {(!isCurrentResult || result.loading) ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-slate-400">
          <LoaderCircle size={16} className="animate-spin" /> Loading {type}...
        </p>
      ) : result.error ? (
        <p role="alert" className="mt-4 text-sm text-rose-300">{result.error}</p>
      ) : result.users.length ? (
        <>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {result.users.map(person => (
              <Link key={person._id} to={`/users/${encodeURIComponent(person.username)}`}
                className="rounded-xl border border-slate-700 bg-slate-950/50 p-3 no-underline hover:border-sky-400/50">
                <span className="block font-bold text-slate-100">{person.name}</span>
                <span className="text-xs text-slate-400">@{person.username}</span>
              </Link>
            ))}
          </div>
          {result.total > 30 && (
            <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
              <span>Page {page} of {totalPages} · {result.total} users</span>
              <div className="flex gap-2">
                <button type="button" disabled={page <= 1} onClick={() => onPageChange(value => value - 1)}
                  className="rounded-lg border border-slate-700 px-3 py-2 disabled:opacity-40">Previous</button>
                <button type="button" disabled={page >= totalPages} onClick={() => onPageChange(value => value + 1)}
                  className="rounded-lg border border-slate-700 px-3 py-2 disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="mt-4 text-sm text-slate-400">No {type} yet.</p>
      )}
    </section>
  );
}

export default function UserProfilePage() {
  const { username } = useParams();
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [profileState, setProfileState] = useState({
    username: "",
    profile: null,
    loading: true,
    error: ""
  });
  const [updating, setUpdating] = useState(false);
  const [following, setFollowing] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState("");
  const [aboutDraft, setAboutDraft] = useState("");
  const [connectionType, setConnectionType] = useState("");
  const [connectionPage, setConnectionPage] = useState(1);
  const [showDeleteForm, setShowDeleteForm] = useState(false);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    api.get(`/users/${encodeURIComponent(username)}`)
      .then(({ data }) => {
        if (active) {
          setProfileState({ username, profile: data.profile, loading: false, error: "" });
          setUsernameDraft(data.profile.username || "");
          setAboutDraft(data.profile.about || "");
        }
      })
      .catch(requestError => {
        if (active) {
          setProfileState({
            username,
            profile: null,
            loading: false,
            error: getApiError(requestError)
          });
        }
      });
    return () => { active = false; };
  }, [username]);

  const profile = profileState.username === username ? profileState.profile : null;
  const loading = profileState.username !== username || profileState.loading;
  const isOwnProfile = Boolean(profile?.isOwner);
  const publicError = profileState.username === username ? profileState.error : "";

  async function toggleFollow() {
    if (!profile) return;
    setFollowing(true);
    setError("");
    const shouldFollow = !profile.isFollowing;
    try {
      if (shouldFollow) {
        await api.post(`/users/${profile._id}/follow`);
      } else {
        await api.delete(`/users/${profile._id}/follow`);
      }
      setProfileState(previous => ({
        ...previous,
        profile: {
          ...previous.profile,
          isFollowing: shouldFollow,
          followersCount: Math.max(
            0,
            (previous.profile.followersCount || 0) + (shouldFollow ? 1 : -1)
          )
        }
      }));
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setFollowing(false);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setUpdating(true);
    const nextUsername = usernameDraft.trim().toLowerCase();
    try {
      const { data } = await api.patch("/users/me/profile", {
        username: nextUsername,
        about: aboutDraft
      });
      setProfileState(previous => ({
        ...previous,
        username: data.profile.username,
        profile: { ...previous.profile, ...data.profile }
      }));
      setUsernameDraft(data.profile.username);
      setAboutDraft(data.profile.about || "");
      updateUser({
        username: data.profile.username,
        about: data.profile.about || ""
      });
      setNotice("Your profile has been updated.");
      if (data.profile.username !== username) {
        navigate(`/users/${encodeURIComponent(data.profile.username)}`, { replace: true });
      }
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setUpdating(false);
    }
  }

  async function deleteAccount(credential) {
    if (!deleteConfirmed || !credential) return;
    setError("");
    setDeletingAccount(true);
    try {
      await api.delete("/auth/account", { data: { credential } });
      await logout();
      navigate("/login", { replace: true });
    } catch (requestError) {
      setError(getApiError(requestError));
      setDeletingAccount(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center bg-[#070B12] text-slate-400">
      <LoaderCircle className="mr-2 animate-spin" size={20} /> Loading profile...
    </main>;
  }
  if (!profile) {
    return <main className="min-h-screen bg-[#070B12] p-8 text-center text-slate-400">
      <p>{publicError || "Profile not found."}</p>
      <Link to="/dashboard" className="mt-4 inline-block text-sky-300">Return to dashboard</Link>
    </main>;
  }

  const showError = error || publicError;
  return (
    <main className="min-h-screen bg-[#070B12] px-4 py-8 text-slate-100 sm:px-6">
      <section className="mx-auto max-w-5xl">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-700 bg-slate-900/80 p-5 shadow-xl shadow-black/20 sm:p-7">
          <div>
            <Link to="/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-sky-300 no-underline">
              <ArrowLeft size={16} /> Dashboard
            </Link>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">CodeAtlas profile</p>
            <h1 className="mt-2 text-3xl font-black text-white">{profile.name}</h1>
            <p className="mt-1 text-slate-400">@{profile.username}</p>
            {!isOwnProfile && (
              <button type="button" disabled={following} onClick={toggleFollow}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-600 disabled:opacity-50">
                {following ? <LoaderCircle size={16} className="animate-spin" /> :
                  profile.isFollowing ? <UserMinus size={16} /> : <UserPlus size={16} />}
                {profile.isFollowing ? "Unfollow" : "Follow"}
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => {
              setConnectionType(connectionType === "followers" ? "" : "followers");
              setConnectionPage(1);
            }} className="min-w-24 rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-left hover:border-sky-400/50">
              <span className="block text-xl font-black text-white">{profile.followersCount || 0}</span>
              <span className="text-xs text-slate-400">Followers</span>
            </button>
            <button type="button" onClick={() => {
              setConnectionType(connectionType === "following" ? "" : "following");
              setConnectionPage(1);
            }} className="min-w-24 rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-left hover:border-sky-400/50">
              <span className="block text-xl font-black text-white">{profile.followingCount || 0}</span>
              <span className="text-xs text-slate-400">Following</span>
            </button>
          </div>
        </header>

        {showError && <p role="alert" className="mb-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{showError}</p>}
        {notice && <p role="status" className="mb-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-200">{notice}</p>}

        {connectionType && (
          <PublicConnections
            key={`${profile.username}-${connectionType}`}
            username={profile.username}
            type={connectionType}
            page={connectionPage}
            onPageChange={setConnectionPage}
          />
        )}

        {isOwnProfile ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,.7fr)]">
            <form onSubmit={saveProfile} className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5 sm:p-7">
              <h2 className="text-xl font-extrabold">Your account</h2>
              <div className="mt-5">
                <label htmlFor="profile-username" className="mb-2 block text-sm font-bold text-slate-300">Username</label>
                <input id="profile-username" value={usernameDraft} onChange={event => setUsernameDraft(event.target.value)}
                  minLength={3} maxLength={25} pattern="[A-Za-z0-9_]{3,25}" required
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm outline-none focus:border-sky-400" />
                <p className="mt-1 text-xs text-slate-500">3–25 letters, numbers, or underscores.</p>
              </div>
              <div className="mt-5">
                <span className="mb-2 block text-sm font-bold text-slate-300">Registered email</span>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm">
                  <span>{profile.email || user?.email}</span>
                  <span className={`inline-flex items-center gap-1 text-xs ${
                    profile.isEmailVerified ? "text-emerald-300" : "text-amber-300"
                  }`}>
                    <ShieldCheck size={14} />
                    {profile.isEmailVerified ? "Verified" : "Unverified"}
                  </span>
                </div>
              </div>
              <div className="mt-5">
                <label htmlFor="profile-about" className="mb-2 block text-sm font-bold text-slate-300">About me</label>
                <textarea id="profile-about" value={aboutDraft} onChange={event => setAboutDraft(event.target.value)}
                  maxLength={500} rows={5} placeholder="Share a little about your coding journey..."
                  className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm outline-none focus:border-sky-400" />
                <p className="mt-1 text-right text-xs text-slate-500">{aboutDraft.length}/500 · visible on your public profile</p>
              </div>
              <button type="submit" disabled={updating}
                className="mt-5 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-600 disabled:opacity-50">
                {updating ? "Saving..." : "Save profile"}
              </button>
              <Link to="/dashboard" className="ml-3 inline-flex rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-bold text-slate-300 no-underline hover:bg-slate-800">
                Open full dashboard
              </Link>
            </form>

            <div className="space-y-5">
              <section className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5">
                <h2 className="text-lg font-extrabold">Session</h2>
                <p className="mt-2 text-sm text-slate-400">Sign out from your CodeAtlas account on this device.</p>
                <button type="button" onClick={handleLogout}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-bold text-slate-200 hover:bg-slate-800">
                  <LogOut size={16} /> Log out
                </button>
              </section>

              <details className="rounded-2xl border border-rose-400/30 bg-slate-900/80 p-5">
                <summary className="cursor-pointer text-sm font-bold text-rose-200">Delete account</summary>
                <p className="mt-3 text-sm leading-6 text-slate-400">
                  This permanently removes your account, connected coding profiles, follows, and saved CodeAtlas data.
                </p>
                {!showDeleteForm ? (
                  <button type="button" onClick={() => setShowDeleteForm(true)}
                    className="mt-4 rounded-lg border border-rose-400/30 px-4 py-2 text-sm font-bold text-rose-200 hover:bg-rose-400/10">
                    Continue
                  </button>
                ) : (
                  <div className="mt-4 space-y-3">
                    <label className="flex items-start gap-2 text-sm text-slate-400">
                      <input type="checkbox" checked={deleteConfirmed}
                        onChange={event => setDeleteConfirmed(event.target.checked)} className="mt-1" />
                      I understand this action cannot be undone.
                    </label>
                    <p className="text-sm text-slate-400">
                      Reauthenticate with the Google account linked to this profile.
                    </p>
                    {import.meta.env.VITE_GOOGLE_CLIENT_ID ? (
                      <div className={deletingAccount || !deleteConfirmed ? "pointer-events-none opacity-50" : ""}>
                        <GoogleLogin
                          onSuccess={response => {
                            if (response.credential) {
                              deleteAccount(response.credential);
                            } else {
                              setError("Google did not return a sign-in credential.");
                            }
                          }}
                          onError={() => setError("Google reauthentication failed. Please try again.")}
                          useOneTap={false}
                        />
                      </div>
                    ) : (
                      <p role="alert" className="text-sm text-rose-300">
                        Google sign-in is not configured for this deployment.
                      </p>
                    )}
                    {deletingAccount && (
                      <p className="flex items-center gap-2 text-sm text-slate-300">
                        <LoaderCircle size={15} className="animate-spin" />
                        Deleting account...
                      </p>
                    )}
                  </div>
                )}
              </details>
            </div>
          </div>
        ) : (
          <>
            <section className="mt-6 rounded-2xl border border-slate-700 bg-slate-900/80 p-5 sm:p-7">
              <h2 className="text-lg font-extrabold">About me</h2>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-300">
                {profile.about || "This user has not added an About me section yet."}
              </p>
            </section>

            <section className="mt-6">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold">Connected coding profiles</h2>
                  <p className="mt-1 text-sm text-slate-400">Public platform accounts and their latest CodeAtlas stats.</p>
                </div>
                <span className="text-xs text-slate-500">{profile.accounts?.length || 0} connected</span>
              </div>
              {profile.accounts?.length ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {profile.accounts.map(account => (
                    <article key={account._id} className="rounded-2xl border border-slate-700 bg-slate-900/80 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-extrabold capitalize text-white">{account.platform}</h3>
                          <p className="mt-1 text-sm text-slate-400">{account.handle}</p>
                        </div>
                        {account.isVerified && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                            <CheckCircle2 size={14} /> Verified
                          </span>
                        )}
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        {publicMetrics.map(([key, label, percent]) => (
                          <div key={key} className="rounded-xl border border-slate-800 bg-slate-950/50 p-3">
                            <p className="text-lg font-black text-sky-200">{metricValue(account.stats?.[key], percent)}</p>
                            <p className="text-[11px] text-slate-500">{label}</p>
                          </div>
                        ))}
                      </div>
                      {account.profileUrl && (
                        <a href={account.profileUrl} target="_blank" rel="noreferrer"
                          className="mt-4 inline-block text-xs font-bold text-sky-300 no-underline hover:underline">
                          View {account.platform} profile
                        </a>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-slate-700 px-4 py-12 text-center text-sm text-slate-400">
                  No coding profiles have been connected yet.
                </p>
              )}
            </section>
          </>
        )}
      </section>
    </main>
  );
}
