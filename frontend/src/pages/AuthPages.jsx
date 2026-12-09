
import { useState, useEffect, useRef} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserRound,
} from "lucide-react";

import InteractiveSurface from "../components/InteractiveSurface";
import { useAuth } from "../context/AuthContext";
import api, { getApiError } from "../lib/api";

const PENDING_VERIFICATION_KEY = "codeatlas_pending_verification_email";

// SHARED AUTH LAYOUT
function AuthLayout({
  children,
  heading,
  description,
  mode = "login",
}) {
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
                  <p className="text-sm font-bold text-slate-800">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {item.desc}
                  </p>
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
                {mode === "register" ? (
                  <UserRound size={23} />
                ) : mode === "forgot" ? (
                  <Mail size={23} />
                ) : mode === "reset" ? (
                  <LockKeyhole size={23} />
                ) : (
                  <Code2 size={23} />
                )}
              </div>

              <h2 className="text-[28px] font-extrabold tracking-tight text-slate-900">
                {heading}
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                {description}
              </p>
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

// PASSWORD INPUT
function PasswordField({
  label,
  value,
  onChange,
  placeholder = "Enter your password",
  autoComplete = "new-password",
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label className="auth-label">{label}</label>

      <div className="auth-input-wrap">
        <LockKeyhole size={17} className="auth-input-icon" />

        <input
          className="auth-input auth-password-input"
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required
          minLength={8}
          autoComplete={autoComplete}
        />

        <button
          type="button"
          onClick={() => setVisible(!visible)}
          className="auth-eye"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

// SUBMIT BUTTON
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

// FEEDBACK MESSAGE
function Message({ children, success = false }) {
  if (!children) return null;

  return (
    <div className={`auth-message ${success ? "auth-success" : "auth-error"}`}>
      {success && <CheckCircle2 size={17} />}
      <span>{children}</span>
    </div>
  );
}

// LOGIN PAGE
export function LoginPage() {
  const navigate = useNavigate();
  const { login, loading, startDemo, resendVerification } = useAuth();
  const [email, setEmail] = useState(() =>
    new URLSearchParams(window.location.search).get("email") || ""
  );
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [needsVerification, setNeedsVerification] = useState(() =>
    new URLSearchParams(window.location.search).get("verify") === "1"
  );
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNeedsVerification(false);
    setResendMessage("");
    setResendError(false);

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    const result = await login({
      email: email.trim().toLowerCase(),
      password
    });

    if (result.success) {
      localStorage.removeItem(PENDING_VERIFICATION_KEY);
      navigate("/dashboard", { replace: true });
    } else {
      setError(result.message);
      if (result.requiresEmailVerification) {
        setNeedsVerification(true);
      }
    }
  }

  async function handleResendVerification() {
    if (!email.trim()) {
      setResendMessage("Enter your email address first.");
      return;
    }

    setResending(true);
    setResendMessage("");

    try {
      const result = await resendVerification(email.trim().toLowerCase());
      setResendMessage(result.message);
      setResendError(!result.success);
    } catch {
      setResendMessage("Could not resend the email. Please try again.");
      setResendError(true);
    } finally {
      setResending(false);
    }
  }
  return (
    <AuthLayout
      heading="Welcome back!"
      description="Log in to continue your coding journey."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="auth-label">Email address</label>

          <div className="auth-input-wrap">
            <Mail size={17} className="auth-input-icon" />

            <input
              className="auth-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <PasswordField
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
        />

        <div className="flex items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-500">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 accent-[#45B6E8]"
            />
            Remember me
          </label>

          <Link
            to="/forgot-password"
            className="text-xs font-bold text-[#249dcc] no-underline hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Message>{error}</Message>

        <div className="space-y-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
          <p className="text-sm font-semibold text-slate-700">
            {needsVerification
              ? "Your email is not verified yet."
              : "Need to verify your email?"}
          </p>
          <p className="text-xs leading-5 text-slate-600">
            Enter your email above and we’ll send a fresh verification link if your account is still pending.
          </p>
          <button
            type="button"
            disabled={resending || loading || !email.trim()}
            onClick={handleResendVerification}
            className="w-full rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-60"
          >
            {resending ? "Sending..." : "Resend verification email"}
          </button>
          {resendMessage && (
            <Message success={!resendError}>{resendMessage}</Message>
          )}
        </div>

        <AuthButton disabled={loading}>
          {loading ? "Logging in..." : "Log in"} <ArrowRight size={17} />
        </AuthButton>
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
</form>

      <div className="auth-divider">
        <span>NEW TO CODEATLAS?</span>
      </div>

      <p className="text-center text-sm text-slate-500">
        Don't have an account?{" "}
        <Link
          to={email.trim()
            ? `/register?email=${encodeURIComponent(email.trim())}`
            : "/register"}
          className="font-extrabold text-[#249dcc] no-underline hover:underline"
        >
          Create account
        </Link>
      </p>
    </AuthLayout>
  );
}

// REGISTER PAGE
export function RegisterPage() {
  const { register, resendVerification, loading } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState(() =>
    new URLSearchParams(window.location.search).get("email") || ""
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState("");
  const [pendingEmail, setPendingEmail] = useState(() =>
    localStorage.getItem(PENDING_VERIFICATION_KEY) || ""
  );
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setResendMessage("");
    setResendError(false);

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    if (!terms) {
      setError("Please accept the terms to continue.");
      return;
    }

    const baseUsername = email.split("@")[0]
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 20);

    const username = `${baseUsername || "developer"}_${Math.floor(1000 + Math.random() * 9000)}`;

    const result = await register({
      name: name.trim(),
      username,
      email: email.trim().toLowerCase(),
      password
    });

    if (result.success && result.requiresEmailVerification) {
      const normalizedEmail = email.trim().toLowerCase();
      localStorage.setItem(PENDING_VERIFICATION_KEY, normalizedEmail);
      setPendingEmail(normalizedEmail);
    } else if (!result.success) {
      setError(result.message);
    } else {
      setError("Unexpected server response. Please contact support.");
    }
  }

  async function handleResend() {
    setResending(true);
    setResendMessage("");
    setResendError(false);

    try {
      const result = await resendVerification(pendingEmail);
      setResendMessage(result.message);
      setResendError(!result.success);
    } finally {
      setResending(false);
    }
  }

  function useDifferentEmail() {
    localStorage.removeItem(PENDING_VERIFICATION_KEY);
    setPendingEmail("");
    setResendMessage("");
    setResendError(false);
  }

  if (pendingEmail) {
    return (
      <AuthLayout
        mode="register"
        heading="Check your inbox"
        description="Your account is almost ready. Verify your email to activate it."
      >
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E5F6FC] text-[#249dcc]">
            <Mail size={30} />
          </div>
          <p className="text-sm leading-7 text-slate-600">
            We sent a verification link to
            <br />
            <strong className="break-all text-slate-800">{pendingEmail}</strong>
          </p>
          <p className="text-xs leading-6 text-slate-500">
            The link expires in 15 minutes. Check your spam folder if it doesn't arrive.
          </p>
          <Message success={!resendError}>{resendMessage}</Message>
          <button
            type="button"
            disabled={resending}
            onClick={handleResend}
            className="auth-submit w-full disabled:opacity-60"
          >
            {resending ? "Sending..." : "Resend verification email"}
          </button>
          <Link
            to={`/login?email=${encodeURIComponent(pendingEmail)}&verify=1`}
            className="block text-sm font-bold text-[#249dcc] no-underline"
          >
            Continue to login
          </Link>
          <button
            type="button"
            onClick={useDifferentEmail}
            className="text-xs font-semibold text-slate-500 underline underline-offset-2"
          >
            Use a different email address
          </button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      mode="register"
      heading="Create your account"
      description="One account. All your coding identities."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="auth-label">Full name</label>
          <div className="auth-input-wrap">
            <UserRound size={17} className="auth-input-icon" />
            <input
              className="auth-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={50}
            />
          </div>
        </div>

        <div>
          <label className="auth-label">Email address</label>
          <div className="auth-input-wrap">
            <Mail size={17} className="auth-input-icon" />
            <input
              className="auth-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              maxLength={254}
            />
          </div>
        </div>

        <PasswordField
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
        />

        <PasswordField
          label="Confirm password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Enter your password again"
        />

        <label className="flex cursor-pointer items-start gap-2 text-xs leading-5 text-slate-500">
          <input
            type="checkbox"
            checked={terms}
            onChange={(e) => setTerms(e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-[#45B6E8]"
          />
          I agree to the CodeAtlas terms and privacy policy.
        </label>

        <Message>{error}</Message>

        <AuthButton disabled={loading}>
          {loading ? "Creating account..." : "Create account"} <ArrowRight size={17} />
        </AuthButton>
      </form>

      <div className="auth-divider">
        <span>ALREADY A MEMBER?</span>
      </div>

      <p className="text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-extrabold text-[#249dcc] no-underline hover:underline"
        >
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
// FORGOT PASSWORD PAGE
export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post("/auth/forgot-password", {
        email: email.trim().toLowerCase()
      });
      setMessage(
        response.data?.message ||
        "If an account exists for this email, a password reset link has been sent."
      );
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      mode="forgot"
      heading="Forgot password?"
      description="Enter the email address associated with your account."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="auth-label">Email address</label>

          <div className="auth-input-wrap">
            <Mail size={17} className="auth-input-icon" />

            <input
              className="auth-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <Message>{error}</Message>
        <Message success>{message}</Message>

        <AuthButton disabled={submitting}>
          {submitting ? "Sending..." : "Send recovery link"} <ArrowRight size={17} />
        </AuthButton>

        <Link
          to="/login"
          className="flex items-center justify-center gap-2 text-sm font-bold text-slate-500 no-underline hover:text-[#249dcc]"
        >
          <ArrowLeft size={15} /> Back to login
        </Link>
      </form>
    </AuthLayout>
  );
}

// RESET PASSWORD PAGE
export function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!token) {
      setError("Missing password reset token. Please request a new link.");
      return;
    }

    if (password.length < 8 || password.length > 128) {
      setError("Password must contain 8 to 128 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post(
        `/auth/reset-password/${encodeURIComponent(token)}`,
        { password }
      );
      setMessage(
        response.data?.message ||
        "Password reset successful. Redirecting to login..."
      );
      setPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      mode="reset"
      heading="Set a new password"
      description="Choose a strong password for your CodeAtlas account."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <PasswordField
          label="New password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <PasswordField
          label="Confirm new password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        <Message>{error}</Message>
        <Message success>{message}</Message>

        <AuthButton disabled={submitting}>
          {submitting ? "Resetting..." : "Reset password"} <ArrowRight size={17} />
        </AuthButton>

        <Link
          to="/login"
          className="flex items-center justify-center gap-2 text-sm font-bold text-slate-500 no-underline hover:text-[#249dcc]"
        >
          <ArrowLeft size={15} /> Back to login
        </Link>
      </form>
    </AuthLayout>
  );
}

export function ChangePasswordPage() {
  const { demoMode } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (newPassword.length < 8 || newPassword.length > 128) {
      setError("New password must contain 8 to 128 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    if (demoMode) {
      setError("Password changes are unavailable in demo mode.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post("/auth/change-password", {
        currentPassword,
        newPassword
      });
      setMessage(response.data?.message || "Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      mode="reset"
      heading="Change your password"
      description="Confirm your current password before choosing a new one."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <PasswordField
          label="Current password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          placeholder="Enter your current password"
          autoComplete="current-password"
        />
        <PasswordField
          label="New password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
        />
        <PasswordField
          label="Confirm new password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />

        <Message>{error}</Message>
        <Message success>{message}</Message>

        <AuthButton disabled={submitting || demoMode}>
          {submitting ? "Changing..." : "Change password"} <ArrowRight size={17} />
        </AuthButton>

        <Link
          to="/dashboard"
          className="flex items-center justify-center gap-2 text-sm font-bold text-slate-500 no-underline hover:text-[#249dcc]"
        >
          <ArrowLeft size={15} /> Back to dashboard
        </Link>
      </form>
    </AuthLayout>
  );
}






// EMAIL VERIFICATION RESULT PAGE
export function EmailVerificationPage() {
  const navigate = useNavigate();
  const { completeEmailVerification, resendVerification } = useAuth();
  const [status, setStatus] = useState("checking");
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState(false);
  const [pendingEmail] = useState(() =>
    localStorage.getItem(PENDING_VERIFICATION_KEY) || ""
  );
  const verificationStartedRef = useRef(false);

  useEffect(() => {
    if (verificationStartedRef.current) return;
    verificationStartedRef.current = true;
    let active = true;

    async function verify() {
      const params = new URLSearchParams(window.location.search);
      const token = params.get("token");

      if (!token) {
        if (active) setStatus("This verification link is missing or invalid.");
        return;
      }

      try {
        const response = await api.get("/auth/verify-email", {
          params: { token }
        });

        if (!response.data?.accessToken || !response.data?.user) {
          throw new Error("The server returned an incomplete login response.");
        }

        localStorage.removeItem(PENDING_VERIFICATION_KEY);
        completeEmailVerification(response.data);

        if (active) {
          navigate("/?verified=1", { replace: true });
        }
      } catch (error) {
        if (active) {
          setStatus(
            typeof error.response?.data === "string"
              ? error.response.data
              : error.response?.data?.message ||
                error.message ||
                "This verification link is invalid or expired."
          );
        }
      }
    }

    verify();
  }, [navigate, completeEmailVerification]);

  async function handleResendVerification() {
    setResending(true);
    setResendMessage("");
    setResendError(false);
    try {
      const result = await resendVerification(pendingEmail);
      setResendMessage(result.message);
      setResendError(!result.success);
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthLayout
      heading={status === "checking" ? "Verifying your email..." : "Verification unsuccessful"}
      description={
        status === "checking"
          ? "Please wait while we activate your account and sign you in."
          : status
      }
    >
      <div className="text-center">
        {status === "checking" ? (
          <p className="text-sm text-slate-500">
            Your account is being activated securely.
          </p>
        ) : (
          <div className="space-y-4">
            {pendingEmail && (
              <div className="space-y-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-left">
                <p className="text-sm font-semibold text-slate-700">
                  The link may have expired. Request a fresh verification email.
                </p>
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendVerification}
                  className="w-full rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-60"
                >
                  {resending ? "Sending..." : "Resend verification email"}
                </button>
                {resendMessage && (
                  <Message success={!resendError}>{resendMessage}</Message>
                )}
              </div>
            )}
            <Link
              to={pendingEmail
                ? `/login?email=${encodeURIComponent(pendingEmail)}&verify=1`
                : "/register"}
              className="block text-sm font-bold text-[#249dcc] no-underline"
            >
              {pendingEmail ? "Continue to login" : "Back to registration"}
            </Link>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}


