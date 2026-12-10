import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Code2,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserRound,
} from "lucide-react";

import InteractiveSurface from "../components/InteractiveSurface";
import { useAuth } from "../context/AuthContext";

function AuthLayout({ children, heading, description, mode = "login" }) {
  return (
    <main className="auth-page min-h-screen bg-white">
      <div className="auth-background" />
      <header className="relative z-10 mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 no-underline">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#45B6E8] text-white shadow-md shadow-sky-100">
            <Code2 size={23} strokeWidth={2.5} />
          </div>
          <span className="text-[21px] font-extrabold tracking-tight text-slate-800">
            Code<span className="text-[#45B6E8]">Atlas</span>
            <span className="text-[#83D447]">.</span>
          </span>
        </Link>
        <Link
          to="/"
          className="flex items-center gap-2 text-sm font-semibold text-slate-500 no-underline transition hover:text-[#249dcc]"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>
      </header>

      <section className="relative z-10 mx-auto grid min-h-[calc(100vh-76px)] max-w-7xl items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_0.9fr] lg:gap-20">
        <div className="hidden lg:block">
          <div className="auth-kicker">
            <Sparkles size={14} />
            Your coding journey starts here
          </div>
          <h1 className="mt-7 max-w-xl text-[53px] font-extrabold leading-[1.15] tracking-[-2.8px] text-slate-900">
            One home for your
            <br />
            <span className="auth-gradient">coding universe.</span>
          </h1>
          <p className="mt-6 max-w-lg text-[15px] leading-8 text-slate-500">
            Connect your competitive programming profiles, understand your
            progress and grow with a community of developers.
          </p>
          <div className="mt-10 space-y-5">
            {[
              {
                icon: <BarChart3 size={19} />,
                title: "Understand your progress",
                desc: "Your coding journey, organized in one place.",
                color: "blue",
              },
              {
                icon: <Trophy size={19} />,
                title: "Compete and improve",
                desc: "Track achievements across platforms.",
                color: "green",
              },
              {
                icon: <ShieldCheck size={19} />,
                title: "Your accounts, your control",
                desc: "Manage connected profiles securely.",
                color: "pink",
              },
            ].map((item) => (
              <div key={item.title} className="flex items-center gap-4">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    item.color === "blue"
                      ? "bg-[#E5F6FC] text-[#249dcc]"
                      : item.color === "green"
                        ? "bg-[#EFF9E7] text-[#6BAF3C]"
                        : "bg-[#FCEAF1] text-[#D76D94]"
                  }`}
                >
                  {item.icon}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-12 flex items-center gap-2 text-xs font-semibold text-slate-400">
            <span className="h-2 w-2 rounded-full bg-[#83D447]" />
            Built for developers who never stop growing.
          </div>
        </div>

        <div className="mx-auto w-full max-w-[460px]">
          <div className="mb-7 flex items-center justify-center gap-2 lg:hidden">
            <Code2 className="text-[#45B6E8]" size={22} />
            <span className="text-sm font-bold text-slate-600">
              Your coding universe awaits
            </span>
          </div>
          <div className="auth-form-card">
            <div className="mb-7">
              <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E5F6FC] text-[#249dcc]">
                {mode === "register" ? <UserRound size={23} /> : <Code2 size={23} />}
              </div>
              <h2 className="text-[28px] font-extrabold tracking-tight text-slate-900">
                {heading}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
            </div>
            {children}
          </div>
          <p className="mt-6 text-center text-[11px] text-slate-400">
            By continuing, you agree to use CodeAtlas responsibly.
          </p>
        </div>
      </section>
    </main>
  );
}

function Message({ children, success = false }) {
  if (!children) return null;

  return (
    <div className={`auth-message ${success ? "auth-success" : "auth-error"}`}>
      {success && <CheckCircle2 size={17} />}
      <span>{children}</span>
    </div>
  );
}

function AuthButton({ children, disabled = false }) {
  return (
    <InteractiveSurface
      as="button"
      intensity="small"
      type="submit"
      disabled={disabled}
      className="auth-submit disabled:opacity-60"
    >
      {children}
    </InteractiveSurface>
  );
}

function GoogleAuthPage({ isRegister = false }) {
  const navigate = useNavigate();
  const { googleLogin, loading, startDemo } = useAuth();
  const [credential, setCredential] = useState("");
  const [username, setUsername] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState("");
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  async function completeGoogleSignIn(googleCredential, chosenUsername) {
    setError("");
    const result = await googleLogin({
      credential: googleCredential,
      ...(chosenUsername ? { username: chosenUsername } : {}),
    });

    if (result.success) {
      navigate("/dashboard", { replace: true });
    } else {
      if (result.requiresUsername) setCredential(googleCredential);
      setError(result.message);
    }
  }

  async function handleCreateAccount(event) {
    event.preventDefault();
    if (!termsAccepted) {
      setError("Please accept the terms to create your account.");
      return;
    }
    await completeGoogleSignIn(credential, username.trim());
  }

  return (
    <AuthLayout
      mode={isRegister ? "register" : "login"}
      heading={isRegister ? "Create your account" : "Welcome back!"}
      description={
        isRegister
          ? "Continue with Google and choose your CodeAtlas username."
          : "Sign in securely with your Google account."
      }
    >
      <div className="space-y-5">
        {clientId ? (
          <div className="flex justify-center">
            <GoogleLogin
              onSuccess={(response) => {
                if (!response.credential) {
                  setError("Google did not return a sign-in credential.");
                  return;
                }
                completeGoogleSignIn(response.credential);
              }}
              onError={() => setError("Google sign-in failed. Please try again.")}
              useOneTap={false}
            />
          </div>
        ) : (
          <Message>Google sign-in is not configured for this deployment.</Message>
        )}

        {credential && (
          <form onSubmit={handleCreateAccount} className="space-y-4">
            <div>
              <label className="auth-label" htmlFor="google-username">
                Choose a username
              </label>
              <div className="auth-input-wrap">
                <UserRound size={17} className="auth-input-icon" />
                <input
                  id="google-username"
                  className="auth-input"
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder="3–25 letters, numbers, or underscores"
                  autoComplete="username"
                  minLength={3}
                  maxLength={25}
                  pattern="[A-Za-z0-9_]{3,25}"
                  required
                />
              </div>
            </div>
            <label className="flex cursor-pointer items-start gap-2 text-xs leading-5 text-slate-500">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(event) => setTermsAccepted(event.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-[#45B6E8]"
              />
              I agree to the CodeAtlas terms and privacy policy.
            </label>
            <AuthButton disabled={loading}>
              {loading ? "Creating account..." : "Create account"}
              <ArrowRight size={17} />
            </AuthButton>
          </form>
        )}

        <Message>{error}</Message>

        {!isRegister && (
          <button
            type="button"
            onClick={() => {
              startDemo();
              navigate("/dashboard", { replace: true });
            }}
            className="w-full rounded-xl border border-[#45B6E8] bg-[#E5F6FC] px-4 py-3 text-sm font-extrabold text-[#249dcc] transition hover:bg-sky-100"
          >
            Explore demo dashboard
          </button>
        )}

        <div className="auth-divider">
          <span>{isRegister ? "ALREADY A MEMBER?" : "NEW TO CODEATLAS?"}</span>
        </div>
        <p className="text-center text-sm text-slate-500">
          {isRegister ? "Already have an account? " : "Don't have an account? "}
          <Link
            to={isRegister ? "/login" : "/register"}
            className="font-extrabold text-[#249dcc] no-underline hover:underline"
          >
            {isRegister ? "Log in with Google" : "Create account with Google"}
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}

export function LoginPage() {
  return <GoogleAuthPage />;
}

export function RegisterPage() {
  return <GoogleAuthPage isRegister />;
}
