
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bookmark,
  Brain,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Code2,
  Flame,
  Gauge,
  GitCompareArrows,
  Menu,
  ShieldCheck,
  Target,
  Users,
  X,
  Zap,
} from "lucide-react";

import InteractiveSurface from "../components/InteractiveSurface";

const features = [
  {
    icon: <Activity />,
    title: "One developer command center",
    description:
      "Connect Codeforces, LeetCode, CodeChef, AtCoder and GeeksforGeeks, then see your coding identity in one overview.",
    color: "cyan",
    tag: "5 platforms · 1 profile",
  },
  {
    icon: <BarChart3 />,
    title: "Performance analytics",
    description:
      "Follow solved problems, submissions, contests and progress trends instead of guessing how far you've come.",
    color: "green",
    tag: "Progress, made visible",
  },
  {
    icon: <Gauge />,
    title: "Multi-platform rating graphs",
    description:
      "See platform rating histories together with distinct colors. Compare ratings only where the scales match.",
    color: "violet",
    tag: "Compare the curves",
  },
  {
    icon: <Brain />,
    title: "Topic intelligence",
    description:
      "Explore tagged solves, shared topic coverage and the areas where your practice history has room to grow.",
    color: "pink",
    tag: "Find your next topic",
  },
  {
    icon: <BarChart3 />,
    title: "Difficulty breakdown",
    description:
      "Break down available Easy, Medium and Hard solves so you can see how your problem-solving mix changes.",
    color: "amber",
    tag: "Easy → hard",
  },
  {
    icon: <CalendarDays />,
    title: "Contest radar & bookmarks",
    description:
      "Browse contest schedules across supported platforms, track what's next and save contests for later.",
    color: "cyan",
    tag: "Never lose your next contest",
  },
  {
    icon: <GitCompareArrows />,
    title: "Developer comparisons",
    description:
      "Compare CodeAtlas users using their combined verified profiles, or compare two IDs on the same platform.",
    color: "violet",
    tag: "Mixed totals · fair ratings",
  },
  {
    icon: <Flame />,
    title: "Activity heatmap & streaks",
    description:
      "Turn available submission-calendar data into a visual activity history and keep your consistency in view.",
    color: "pink",
    tag: "Show up, then level up",
  },
  {
    icon: <Target />,
    title: "Goals & milestones",
    description:
      "Set progress targets, follow your milestones and keep your next achievement within reach.",
    color: "green",
    tag: "Make progress measurable",
  },
  {
    icon: <Zap />,
    title: "Smart practice recommendations",
    description:
      "Use available topic coverage to surface areas worth exploring and make your next practice session count.",
    color: "amber",
    tag: "Practice with purpose",
  },
  {
    icon: <Bookmark />,
    title: "Public study lists",
    description:
      "Organize useful problems into collections and revisit curated practice lists whenever you're ready.",
    color: "cyan",
    tag: "Build your problem library",
  },
  {
    icon: <ShieldCheck />,
    title: "Verified accounts & updates",
    description:
      "Verify platform ownership, sync profile stats and stay on top of important account and contest updates.",
    color: "green",
    tag: "Your profiles, your progress",
  },
];

const platforms = [
  { name: "Codeforces", short: "CF", color: "#E6F2FF", text: "#2878C8" },
  { name: "LeetCode", short: "LC", color: "#FFF2DC", text: "#C47A17" },
  { name: "CodeChef", short: "CC", color: "#FCEAF1", text: "#C75A83" },
  { name: "AtCoder", short: "AC", color: "#EAF0FF", text: "#5269B8" },
  { name: "GeeksforGeeks", short: "GFG", color: "#EFF9E7", text: "#579C36" },
];

const stats = [
  { value: "05", label: "Platforms", icon: <Code2 />, color: "blue" },
  { value: "12", label: "Connected features", icon: <Users />, color: "green" },
  { value: "360°", label: "Progress view", icon: <Activity />, color: "pink" },
];

function LandingPage() {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [verificationSuccess, setVerificationSuccess] = useState(false);

  useEffect(() => {
    if (searchParams.get("verified") === "1") {
      setVerificationSuccess(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);


  const closeMenu = () => setMobileMenu(false);

  return (
    <main className="min-h-screen overflow-hidden bg-white text-slate-800">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

        .codeatlas-page {
          font-family: 'DM Sans', sans-serif;
          position: relative;
          isolation: isolate;
          overflow-x: clip;
        }

        .codeatlas-page h1,
        .codeatlas-page h2,
        .codeatlas-page h3 {
          font-family: 'Plus Jakarta Sans', sans-serif;
        }

        .gradient-text {
          background: linear-gradient(100deg, #45B6E8 10%, #83D447 95%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .hero-grid {
          background-image:
            linear-gradient(rgba(57,255,136,.10) 1px, transparent 1px),
            linear-gradient(90deg, rgba(56,189,248,.09) 1px, transparent 1px);
          background-size: 48px 48px;
          mask-image: linear-gradient(to bottom, black 5%, transparent 92%);
          opacity: .8;
          animation: grid-drift 24s linear infinite;
        }

        .soft-card {
          border: 1px solid rgba(56,189,248,.2);
          border-radius: 22px;
          background: rgba(3,12,22,.86);
        }

        .feature-card {
          min-height: 286px;
          padding: 24px;
          border: 1px solid rgba(56,189,248,.18);
          border-radius: 22px;
          background: linear-gradient(145deg, rgba(6,19,30,.96), rgba(2,8,16,.91));
          cursor: default;
        }

        .platform-card {
          min-height: 125px;
          padding: 20px;
          border: 1px solid rgba(56,189,248,.16);
          border-radius: 18px;
          background: rgba(3,12,22,.88);
          cursor: default;
        }

        .stat-card {
          padding: 17px;
          border: 1px solid rgba(56,189,248,.18);
          border-radius: 17px;
          background: rgba(3,12,22,.86);
          cursor: default;
        }

        .nav-link {
          display: inline-flex;
          align-items: center;
          padding: 8px 11px;
          border-radius: 10px;
          color: #64748b;
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
        }

        .nav-link:hover {
          color: #249dcc;
        }

        .primary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border: 0;
          border-radius: 12px;
          padding: 13px 20px;
          background: linear-gradient(110deg, #39FF88, #38BDF8);
          color: white;
          font-size: 14px;
          font-weight: 700;
          text-decoration: none;
          box-shadow: 0 8px 30px rgba(56,189,248,.23), 0 0 20px rgba(57,255,136,.12);
          cursor: pointer;
        }

        .primary-button:hover {
          filter: brightness(1.08);
          box-shadow: 0 10px 36px rgba(56,189,248,.34), 0 0 25px rgba(57,255,136,.2);
        }

        .secondary-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border: 1px solid rgba(56,189,248,.26);
          border-radius: 12px;
          padding: 13px 20px;
          background: rgba(4,12,22,.76);
          color: #d7e3f0;
          font-size: 14px;
          font-weight: 700;
          text-decoration: none;
          cursor: pointer;
        }

        .secondary-button:hover {
          border-color: #45B6E8;
          color: #249dcc;
        }

        .dashboard-window {
          border: 1px solid rgba(56,189,248,.32);
          border-radius: 20px;
          background: linear-gradient(145deg, rgba(3,13,25,.94), rgba(1,7,15,.88));
          box-shadow: 0 35px 100px rgba(0,0,0,.58), 0 0 45px rgba(56,189,248,.12);
          backdrop-filter: blur(18px);
        }

        .dashboard-bar {
          height: 7px;
          border-radius: 99px;
          background: #edf2f5;
          overflow: hidden;
        }

        .dashboard-bar > span {
          display: block;
          height: 100%;
          border-radius: inherit;
        }

        .section-kicker {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: 1px solid rgba(56,189,248,.26);
          border-radius: 999px;
          padding: 7px 12px;
          background: rgba(56,189,248,.08);
          color: #7dd3fc;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: .04em;
          text-transform: uppercase;
        }

        .codeatlas-page .landing-header {
          background: rgba(2,7,14,.78) !important;
          border-color: rgba(56,189,248,.16) !important;
          backdrop-filter: blur(18px);
        }

        .codeatlas-page .landing-footer {
          background: rgba(1,7,14,.84) !important;
          border-color: rgba(56,189,248,.14) !important;
        }

        .codeatlas-page .landing-hero {
          min-height: 700px;
          background:
            radial-gradient(ellipse at 74% 48%, rgba(3,30,39,.2), transparent 40%),
            linear-gradient(100deg, rgba(1,6,13,.83), rgba(1,8,15,.56) 57%, rgba(1,6,13,.37)) !important;
        }

        .codeatlas-page .landing-section {
          background: linear-gradient(180deg, rgba(1,7,14,.80), rgba(2,8,16,.70)) !important;
          border-color: rgba(56,189,248,.12) !important;
          backdrop-filter: blur(2px);
        }

        .codeatlas-page .feature-card {
          background: linear-gradient(145deg, rgba(6,19,30,.9), rgba(2,8,16,.82)) !important;
          border-color: rgba(56,189,248,.2) !important;
          box-shadow: 0 16px 50px rgba(0,0,0,.32), inset 0 1px 0 rgba(255,255,255,.035);
          backdrop-filter: blur(14px);
          animation: feature-enter .72s both;
          animation-delay: calc(var(--feature-index, 0) * 55ms);
        }

        .codeatlas-page .platform-card,
        .codeatlas-page .stat-card,
        .codeatlas-page .soft-card {
          background: rgba(3,12,22,.82) !important;
          border-color: rgba(56,189,248,.18) !important;
        }

        .codeatlas-page .feature-card:hover,
        .codeatlas-page .feature-card.fire {
          border-color: rgba(57,255,136,.58) !important;
          box-shadow: 0 22px 65px rgba(0,0,0,.48), 0 0 32px rgba(56,189,248,.12);
        }

        .feature-icon {
          position: relative;
          display: grid;
          place-items: center;
          width: 52px;
          height: 52px;
          border: 1px solid rgba(125,211,252,.22);
          border-radius: 16px;
          background: linear-gradient(145deg, rgba(56,189,248,.16), rgba(57,255,136,.06));
          color: #7dd3fc;
          box-shadow: inset 0 0 18px rgba(56,189,248,.08), 0 0 24px rgba(56,189,248,.08);
        }

        .feature-icon::after {
          content: "";
          position: absolute;
          inset: -5px;
          border: 1px solid rgba(57,255,136,.16);
          border-radius: 20px;
          animation: icon-pulse 3s ease-in-out infinite;
        }

        .feature-index {
          color: rgba(125,211,252,.52);
          font: 700 10px ui-monospace, SFMono-Regular, Menlo, monospace;
          letter-spacing: .12em;
        }

        .hero-visual {
          position: relative;
          perspective: 1300px;
          animation: visual-float 8s ease-in-out infinite;
        }

        .hero-visual::before {
          content: "";
          position: absolute;
          inset: 5% -5%;
          border: 1px solid rgba(56,189,248,.16);
          border-radius: 44px;
          transform: rotateY(-12deg) rotateX(5deg);
          box-shadow: 0 0 70px rgba(56,189,248,.1), inset 0 0 55px rgba(57,255,136,.045);
          animation: ring-glow 5s ease-in-out infinite alternate;
          pointer-events: none;
        }

        .hero-visual .dashboard-window {
          transform: rotateY(-7deg) rotateX(2deg);
          transform-style: preserve-3d;
        }

        .floating-chip {
          animation: chip-float 5s ease-in-out infinite;
        }

        .hero-title,
        .hero-copy {
          animation: feature-enter .8s both;
        }

        .hero-copy { animation-delay: 110ms; }

        @keyframes grid-drift {
          from { background-position: 0 0, 0 0; }
          to { background-position: 96px 48px, 48px 96px; }
        }

        @keyframes feature-enter {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes visual-float {
          0%, 100% { transform: translateY(0) rotateZ(0deg); }
          50% { transform: translateY(-10px) rotateZ(.35deg); }
        }

        @keyframes chip-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }

        @keyframes icon-pulse {
          0%, 100% { opacity: .32; transform: scale(.96); }
          50% { opacity: .8; transform: scale(1.04); }
        }

        @keyframes ring-glow {
          from { opacity: .45; }
          to { opacity: .95; }
        }

        @media (max-width: 640px) {
          .hero-title {
            font-size: clamp(36px, 10.5vw, 44px) !important;
            line-height: 1.08 !important;
            letter-spacing: -2px !important;
          }

          .codeatlas-page .landing-hero {
            min-height: auto;
          }

          .hero-visual::before {
            inset: 0 -2%;
          }

          .hero-visual .dashboard-window {
            transform: none;
          }

          .codeatlas-page .feature-card {
            min-height: 0;
          }
        }

        @media (max-width: 319px) {
          html:has(.codeatlas-page),
          body:has(.codeatlas-page),
          #root:has(.codeatlas-page) {
            width: 100%;
            min-width: 0 !important;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .hero-grid,
          .hero-visual,
          .floating-chip,
          .feature-icon::after,
          .hero-visual::before,
          .hero-title,
          .hero-copy,
          .codeatlas-page .feature-card {
            animation: none !important;
          }

          .hero-visual .dashboard-window {
            transform: none;
          }
        }
      `}</style>

      {verificationSuccess && (
        <div
          role="status"
          className="fixed left-1/2 top-5 z-[100] flex w-[calc(100%-32px)] max-w-xl -translate-x-1/2 items-center gap-3 rounded-2xl border border-[#CDECC0] bg-white px-5 py-4 shadow-xl"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EFF9E7] text-[#579C36]">
            <CheckCircle2 size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-slate-800">
              Email verified successfully!
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              You're registered and logged in. Welcome to CodeAtlas!
            </p>
          </div>
          <button
            type="button"
            onClick={() => setVerificationSuccess(false)}
            className="rounded-lg px-2 py-1 text-lg text-slate-400 hover:bg-slate-100"
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}
      <div className="codeatlas-page">
        {/* NAVBAR */}
        <header className="landing-header sticky top-0 z-30 border-b border-slate-100 bg-white">
          <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
            <a href="#" className="flex items-center gap-2.5 no-underline">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#45B6E8] text-white shadow-md shadow-sky-100">
                <Code2 size={23} strokeWidth={2.5} />
              </div>
              <span className="text-[21px] font-extrabold tracking-tight text-slate-800">
                Code<span className="text-[#45B6E8]">Atlas</span>
                <span className="ml-1 text-[#83D447]">.</span>
              </span>
            </a>

            <nav className="hidden items-center gap-1 md:flex">
              <InteractiveSurface as="a" intensity="small" href="#features" className="nav-link">
                Features
              </InteractiveSurface>
              <InteractiveSurface as="a" intensity="small" href="#platforms" className="nav-link">
                Platforms
              </InteractiveSurface>
              <InteractiveSurface as="a" intensity="small" href="#how-it-works" className="nav-link">
                How it works
              </InteractiveSurface>
            </nav>

            <div className="hidden items-center gap-3 md:flex">
              <a href="/login" className="text-sm font-bold text-slate-600 no-underline hover:text-[#45B6E8]">
                Log in
              </a>
              <InteractiveSurface as="a" intensity="small" href="/register" className="primary-button">
                Get started <ArrowRight size={16} />
              </InteractiveSurface>
            </div>

            <button
              type="button"
              aria-label="Toggle navigation"
              onClick={() => setMobileMenu(!mobileMenu)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 md:hidden"
            >
              {mobileMenu ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>

          {mobileMenu && (
            <div className="absolute left-0 right-0 top-full border-b border-slate-100 bg-white px-5 py-5 shadow-lg md:hidden">
              <div className="flex flex-col gap-3">
                <a onClick={closeMenu} href="#features" className="py-2 text-sm font-semibold text-slate-600">Features</a>
                <a onClick={closeMenu} href="#platforms" className="py-2 text-sm font-semibold text-slate-600">Platforms</a>
                <a onClick={closeMenu} href="#how-it-works" className="py-2 text-sm font-semibold text-slate-600">How it works</a>
                <a onClick={closeMenu} href="/login" className="py-2 text-sm font-semibold text-slate-600">Log in</a>
                <a onClick={closeMenu} href="/register" className="primary-button mt-1">Get started <ArrowRight size={16} /></a>
              </div>
            </div>
          )}
        </header>

        {/* HERO */}
        <section className="landing-hero relative isolate overflow-hidden">
          <div className="hero-grid pointer-events-none absolute inset-0" />

          <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pt-20 lg:grid-cols-[1.03fr_.97fr] lg:gap-12 lg:pb-28 lg:pt-24">
            <div className="hero-copy relative z-10">
              <div className="section-kicker mb-7">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#39FF88] opacity-60" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#39FF88]" />
                </span>
                CODEATLAS · COMMAND CENTER
              </div>

              <h1 className="hero-title max-w-[650px] text-[58px] font-extrabold leading-[1.12] tracking-[-3.4px] text-slate-900">
                All your coding.
                <br />
                <span className="gradient-text">One command center.</span>
              </h1>

              <p className="hero-copy mt-7 max-w-[540px] text-[16px] leading-8 text-slate-400">
                Your competitive programming life is spread across tabs.
                CodeAtlas brings your profiles, ratings, contests and practice
                signals into one vivid dashboard built for your next level.
              </p>

              <div className="mt-9 flex flex-wrap gap-3">
                <InteractiveSurface as="a" intensity="small" href="/register" className="primary-button">
                  Start my profile <ArrowRight size={17} />
                </InteractiveSurface>
                <InteractiveSurface as="a" intensity="small" href="#features" className="secondary-button">
                  Explore all features <ChevronRight size={17} />
                </InteractiveSurface>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-semibold text-slate-400">
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-[#83D447]" />
                  Five connected platforms
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-[#83D447]" />
                  Ratings compared fairly
                </span>
              </div>
            </div>

            {/* DASHBOARD PREVIEW */}
            <div className="hero-visual mx-auto w-full max-w-[570px]">
              <div className="dashboard-window relative z-10 overflow-hidden p-4 sm:p-6">
                <div className="mb-6 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-sky-300">
                      <Code2 size={21} />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-slate-100">Developer command center</p>
                      <p className="text-[11px] text-slate-400">One live map of your coding journey</p>
                    </div>
                  </div>
                  <span className="flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold text-emerald-300">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
                    SYSTEM ONLINE
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {stats.map((stat) => (
                    <InteractiveSurface key={stat.label} intensity="medium" className="stat-card">
                      <div className={`mb-3 inline-flex rounded-lg p-2 ${
                        stat.color === "blue" ? "border border-sky-300/15 bg-sky-400/10 text-sky-300" :
                          stat.color === "green" ? "border border-emerald-300/15 bg-emerald-400/10 text-emerald-300" :
                          "border border-fuchsia-300/15 bg-fuchsia-400/10 text-fuchsia-300"
                      }`}>
                        {stat.icon}
                      </div>
                        <p className="text-xl font-extrabold text-slate-100">{stat.value}</p>
                        <p className="mt-1 text-[10px] font-semibold text-slate-400">{stat.label}</p>
                    </InteractiveSurface>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl border border-sky-300/15 bg-slate-950/60 p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                        <p className="text-xs font-bold text-slate-100">Platform performance signal</p>
                        <p className="mt-1 text-[10px] text-slate-500">A glimpse of the unified overview</p>
                    </div>
                    <BarChart3 size={18} className="text-sky-300" />
                  </div>

                  {[
                    { name: "Codeforces", value: "78%", width: "78%", color: "#38BDF8" },
                    { name: "LeetCode", value: "65%", width: "65%", color: "#F59E0B" },
                    { name: "CodeChef", value: "52%", width: "52%", color: "#FB7185" },
                    { name: "AtCoder", value: "61%", width: "61%", color: "#A78BFA" },
                    { name: "GeeksforGeeks", value: "44%", width: "44%", color: "#4ADE80" },
                  ].map((item) => (
                    <div key={item.name} className="mb-4 last:mb-0">
                      <div className="mb-2 flex justify-between text-[11px] font-semibold">
                          <span className="text-slate-300">{item.name}</span>
                          <span className="font-mono text-slate-400">{item.value}</span>
                      </div>
                        <div className="dashboard-bar bg-slate-800">
                        <span style={{ width: item.width, background: item.color }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-300/10 bg-emerald-400/[.06] p-3">
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg bg-slate-900 p-2 text-emerald-300">
                      <Activity size={16} />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold text-slate-100">Your journey, decoded</p>
                        <p className="text-[10px] text-slate-400">Connect · compare · level up</p>
                    </div>
                  </div>
                  <ArrowRight size={16} className="text-emerald-300" />
                </div>
              </div>

              <div className="floating-chip absolute -bottom-5 -right-3 z-20 hidden items-center gap-2 rounded-xl border border-emerald-300/20 bg-[#06110F]/95 px-4 py-3 shadow-xl sm:flex">
                <div className="rounded-lg bg-emerald-400/10 p-2 text-emerald-300">
                  <ShieldCheck size={17} />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-slate-100">Verified identities</p>
                  <p className="text-[10px] text-slate-400">One trusted profile map</p>
                </div>
              </div>

              <div className="floating-chip absolute -left-4 top-8 z-20 hidden items-center gap-2 rounded-xl border border-sky-300/20 bg-[#06101A]/95 px-3 py-2.5 shadow-xl sm:flex">
                <Gauge size={16} className="text-sky-300" />
                <span className="text-[10px] font-bold tracking-wide text-slate-200">RATING SIGNALS: LIVE</span>
              </div>
            </div>
          </div>
        </section>

        {/* PLATFORMS STRIP */}
        <section id="platforms" className="landing-section border-y border-slate-100 bg-[#FCFDFE] py-14">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mb-8 text-center">
              <p className="text-xs font-extrabold uppercase tracking-[.16em] text-slate-400">
                Five supported platform integrations
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-800">
                All your platforms. <span className="text-[#45B6E8]">One destination.</span>
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {platforms.map((platform) => (
                <InteractiveSurface key={platform.name} intensity="medium" className="platform-card flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold"
                    style={{ background: platform.color, color: platform.text }}
                  >
                    {platform.short}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-700">{platform.name}</p>
                    <p className="mt-1 text-[10px] font-medium text-slate-400">Profile insights in one place</p>
                  </div>
                </InteractiveSurface>
              ))}
            </div>
            <p className="mt-5 text-center text-[11px] text-slate-500">
              Insights vary by platform according to the public profile data available.
            </p>
          </div>
        </section>

        {/* FEATURES */}
        <section id="features" className="landing-section bg-white py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto mb-14 max-w-2xl text-center">
              <span className="section-kicker">
                <Zap size={13} fill="currentColor" />
                12 modules · one coding command center
              </span>
              <h2 className="mt-5 text-4xl font-extrabold tracking-[-1.8px] text-slate-900">
                Every signal. <span className="gradient-text">One advantage.</span>
              </h2>
              <p className="mt-4 text-[15px] leading-7 text-slate-500">
                A complete toolkit for connecting profiles, reading your progress,
                planning practice and staying ready for your next contest.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, index) => (
                <InteractiveSurface
                  key={feature.title}
                  intensity="large"
                  className="feature-card group"
                  style={{ "--feature-index": index }}
                >
                  <div className="flex items-start justify-between">
                    <div className="feature-icon">
                      {feature.icon}
                    </div>
                    <span className="feature-index">
                      MODULE {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <h3 className="mt-7 text-[18px] font-extrabold tracking-tight text-slate-100">
                    {feature.title}
                  </h3>
                  <p className="mt-3 min-h-[72px] text-[13px] leading-6 text-slate-400">
                    {feature.description}
                  </p>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-sky-300/10 pt-4 text-xs font-bold text-sky-300">
                    <span>{feature.tag}</span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sky-300/15 bg-sky-300/[.06] text-emerald-300 transition group-hover:translate-x-1 group-hover:border-emerald-300/40">
                      <ArrowRight size={15} />
                    </span>
                  </div>
                </InteractiveSurface>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="landing-section bg-[#F8FCFE] py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto mb-14 max-w-xl text-center">
              <span className="section-kicker">Three steps to signal clarity</span>
              <h2 className="mt-5 text-4xl font-extrabold tracking-[-1.8px] text-slate-900">
                Connect. <span className="gradient-text">Decode.</span> Improve.
              </h2>
              <p className="mt-4 text-sm leading-7 text-slate-400">
                Your profiles stay yours. Connect verified accounts, then explore the data platforms make available.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {[
                {
                  number: "01",
                  title: "Build your identity",
                  description: "Create a CodeAtlas profile and choose how to represent your coding journey.",
                  icon: <Users />,
                  color: "blue",
                },
                {
                  number: "02",
                  title: "Link your platforms",
                  description: "Connect public coding profiles and verify ownership of the accounts you add.",
                  icon: <Code2 />,
                  color: "green",
                },
                {
                  number: "03",
                  title: "Read your signals",
                  description: "Explore unified stats, compare progress fairly and plan what to practice next.",
                  icon: <BarChart3 />,
                  color: "pink",
                },
              ].map((step) => (
                <InteractiveSurface key={step.number} intensity="medium" className="soft-card p-7">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-extrabold tracking-tight text-slate-600">{step.number}</span>
                    <div className="feature-icon">{step.icon}</div>
                  </div>
                  <h3 className="mt-7 text-lg font-extrabold text-slate-100">{step.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-400">{step.description}</p>
                </InteractiveSurface>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="landing-section landing-cta px-5 py-24 sm:px-8">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[30px] border border-sky-300/20 bg-[#04101B]/90 px-6 py-16 text-center shadow-[0_25px_100px_rgba(0,0,0,.45)] sm:px-12">
            <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-sky-400/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-12 h-64 w-64 rounded-full bg-emerald-400/15 blur-3xl" />

            <div className="relative z-10 mx-auto max-w-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-300/20 bg-emerald-400/10 text-emerald-300 shadow-[0_0_35px_rgba(57,255,136,.12)]">
                <Zap size={25} />
              </div>
              <h2 className="mt-7 text-3xl font-extrabold tracking-[-1.5px] text-slate-100 sm:text-4xl">
                Ready to see your coding <span className="gradient-text">in a new light?</span>
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-slate-400">
                Bring your profiles together and make every practice session count.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <InteractiveSurface as="a" intensity="small" href="/register" className="primary-button">
                  Launch your profile <ArrowRight size={17} />
                </InteractiveSurface>
                <InteractiveSurface as="a" intensity="small" href="#platforms" className="secondary-button">
                  Inspect integrations
                </InteractiveSurface>
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="landing-footer border-t border-slate-100 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-9 sm:px-8 md:flex-row md:items-center md:justify-between">
            <a href="#" className="flex items-center gap-2 no-underline">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-300/20 bg-sky-400/10 text-sky-300">
                <Code2 size={18} />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-slate-100">
                Code<span className="text-[#45B6E8]">Atlas</span>
              </span>
            </a>

            <p className="text-xs text-slate-500">
              Built for developers who never stop growing.
            </p>

            <div className="flex flex-wrap gap-5 text-xs font-semibold text-slate-400">
              <a href="#features" className="no-underline hover:text-[#45B6E8]">Features</a>
              <a href="#platforms" className="no-underline hover:text-[#45B6E8]">Platforms</a>
              <a href="/login" className="no-underline hover:text-[#45B6E8]">Login</a>
            </div>
          </div>
          <div className="border-t border-slate-800 py-4 text-center text-[11px] text-slate-500">
            © {new Date().getFullYear()} CodeAtlas. All rights reserved.
          </div>
        </footer>
      </div>
    </main>
  );
}

export default LandingPage;

