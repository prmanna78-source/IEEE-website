"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  CalendarClock,
  ChevronRight,
  Clock,
  Edit3,
  FileSpreadsheet,
  Flame,
  Gamepad2,
  Home,
  Lock,
  LogOut,
  Monitor,
  Play,
  Plus,
  Radio,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { HostLoginForm } from "./HostLoginForm";
import { StageBackdrop } from "./StageBackdrop";
import type { QuizSummary } from "@/lib/types";

function QuizWaveThumb({ active = false }: { active?: boolean }) {
  return (
    <div
      className={`hidden sm:flex relative w-24 h-16 rounded-xl overflow-hidden shrink-0 border ${
        active
          ? "border-[#F4A928]/60 bg-[#1B110A]"
          : "border-[#38271B] bg-[#140D09]"
      }`}
    >
      <svg
        viewBox="0 0 120 80"
        className="w-full h-full object-cover"
        aria-hidden
      >
        <defs>
          <radialGradient id="thumbGlow" cx="60%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#FF7A2F" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#120B08" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="120" height="80" fill="url(#thumbGlow)" />
        <path
          d="M-10,55 C25,20 55,70 95,30 C110,16 122,26 130,38"
          fill="none"
          stroke="#F4A928"
          strokeWidth="2.2"
          strokeOpacity="0.8"
        />
        <path
          d="M-10,64 C30,35 60,74 105,40"
          fill="none"
          stroke="#E5534B"
          strokeWidth="1.5"
          strokeOpacity="0.7"
        />
        <path
          d="M-10,44 C32,14 68,54 128,18"
          fill="none"
          stroke="#F3D49B"
          strokeWidth="1"
          strokeOpacity="0.45"
        />
      </svg>
    </div>
  );
}

export function HomePortal({
  initialQuizzes,
  initialHostEmail = null,
}: {
  initialQuizzes: QuizSummary[];
  initialHostEmail?: string | null;
}) {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<QuizSummary[]>(initialQuizzes);
  const [hostEmail, setHostEmail] = useState<string | null>(initialHostEmail);
  const [loginOpen, setLoginOpen] = useState(false);

  const [pinInput, setPinInput] = useState("");
  const [pinFocused, setPinFocused] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [scheduleNotice, setScheduleNotice] = useState("");
  const [showAllSchedule, setShowAllSchedule] = useState(false);

  const [selectedQuizId, setSelectedQuizId] = useState(
    initialQuizzes[0]?.id ?? ""
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showMascot, setShowMascot] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hostError, setHostError] = useState("");

  const isHost = Boolean(hostEmail);
  const hostMonogram = hostEmail
    ? hostEmail.split("@")[0].slice(0, 2).toUpperCase()
    : "";

  function focusPinInput() {
    document
      .getElementById("join-console")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => document.getElementById("pin-input")?.focus(), 220);
  }

  function scrollToLineup() {
    document
      .getElementById("scheduled-lineup")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function handleJoinSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = pinInput.replace(/\D/g, "");
    if (cleaned.length !== 6) {
      setJoinError("Enter the 6-digit Game PIN shown on the auditorium screen.");
      return;
    }
    setJoinError("");
    router.push(`/play/${cleaned}`);
  }

  async function handleLaunchHost() {
    if (!isHost) {
      setLoginOpen(true);
      return;
    }
    if (!selectedQuizId) {
      setHostError("Select or create a quiz first.");
      return;
    }
    setLaunching(true);
    setHostError("");
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId: selectedQuizId, showMascot }),
      });
      const data = (await res.json()) as {
        pin?: string;
        hostSecret?: string;
        error?: string;
      };
      if (!res.ok || !data.pin || !data.hostSecret) {
        if (res.status === 401) {
          setHostEmail(null);
          setLoginOpen(true);
        }
        throw new Error(data.error || "Could not launch room.");
      }
      sessionStorage.setItem(`reignite_host_${data.pin}`, data.hostSecret);
      router.push(`/host/${data.pin}`);
    } catch (err) {
      setHostError(err instanceof Error ? err.message : "Failed to start room.");
      setLaunching(false);
    }
  }

  async function refreshQuizzes() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/quizzes", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { quizzes: QuizSummary[] };
        setQuizzes(data.quizzes);
        if (
          data.quizzes.length > 0 &&
          !data.quizzes.some((q) => q.id === selectedQuizId)
        ) {
          setSelectedQuizId(data.quizzes[0].id);
        }
      }
    } catch {
      // ignore transient refresh failure
    } finally {
      setTimeout(() => setRefreshing(false), 300);
    }
  }

  async function handleDeleteQuiz(id: string) {
    setDeletingId(id);
    setHostError("");
    try {
      const res = await fetch(`/api/quizzes/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        throw new Error(d.error || "Could not delete quiz.");
      }
      setQuizzes((prev) => {
        const next = prev.filter((q) => q.id !== id);
        if (selectedQuizId === id) {
          setSelectedQuizId(next[0]?.id ?? "");
        }
        return next;
      });
      setConfirmDeleteId(null);
    } catch (err) {
      setHostError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setHostEmail(null);
    setConfirmDeleteId(null);
    setHostError("");
    router.refresh();
  }

  function handleParticipantQuizTap(qz: QuizSummary) {
    setScheduleNotice(
      qz.isLive
        ? `"${qz.title}" is LIVE right now — enter the 6-digit PIN from the auditorium projector!`
        : `"${qz.title}" (${qz.questionCount} questions) is scheduled by IEEE CS GITAM. Enter the PIN when your host opens the stage.`
    );
    focusPinInput();
  }

  const displayedPublicQuizzes =
    showAllSchedule || quizzes.length <= 3 ? quizzes : quizzes.slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden bg-[#070606]">
      <StageBackdrop />

      {/* Top Glass Navigation Header */}
      <header className="relative z-30 border-b border-[#F4A928]/15 bg-[#090807]/75 backdrop-blur-2xl sticky top-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-18 sm:h-20 flex items-center justify-between gap-3">
          <BrandMark />

          {/* Desktop Center Navigation Pills */}
          <nav className="hidden lg:flex items-center gap-1.5 p-1 rounded-full bg-[#120F0B]/90 border border-[#F4A928]/20">
            <a
              href="#top"
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full btn-amber-pill text-xs font-display font-bold text-[#090909]"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </a>
            <button
              type="button"
              onClick={scrollToLineup}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold text-[#D6CEC2] hover:text-white hover:bg-[#1E1710] transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-[#F4A928]" />
              <span>{isHost ? "Host Stage" : "Quizzes"}</span>
            </button>
            {isHost ? (
              <>
                <Link
                  href="/builder"
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold text-[#D6CEC2] hover:text-white hover:bg-[#1E1710] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[#F4A928]" />
                  <span>Quiz Studio</span>
                </Link>
                <Link
                  href="/builder?import=1"
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold text-[#F3D49B] hover:text-white hover:bg-[#1E1710] transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#F4A928]" />
                  <span>Import .XLSX</span>
                </Link>
              </>
            ) : null}
          </nav>

          {/* Right Auth & Quick Studio Controls */}
          <div className="flex items-center gap-2">
            {isHost ? (
              <>
                <Link
                  href="/builder"
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#18130D] border border-[#F4A928]/45 text-xs font-bold text-[#F3D49B]"
                >
                  <Plus className="w-3.5 h-3.5 text-[#F4A928]" />
                  <span>Studio</span>
                </Link>
                <div
                  className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#15110B] border border-[#F4A928]/40 text-xs font-medium text-[#F5F1E8]"
                  title={hostEmail ?? undefined}
                >
                  <span className="w-7 h-7 rounded-full btn-amber-pill text-[#090909] font-display font-bold text-[11px] flex items-center justify-center">
                    {hostMonogram}
                  </span>
                  <span className="max-w-[140px] truncate hidden md:inline">
                    {hostEmail}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="p-2 sm:px-3 sm:py-2 rounded-full bg-[#14110D] border border-[#32281D] hover:border-[#E5534B]/70 text-xs font-medium text-[#A5A5A5] hover:text-[#F07870] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Sign out from Organiser Console"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full bg-[#15110B]/90 border border-[#F4A928]/40 hover:border-[#F4A928] text-xs font-semibold text-[#F3D49B] hover:text-white transition-all cursor-pointer shadow-[0_0_24px_-10px_rgba(244,169,40,0.5)]"
              >
                <Lock className="w-3.5 h-3.5 text-[#F4A928]" />
                <span>Organiser Login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main
        id="top"
        className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 pt-6 sm:pt-10 pb-10 flex flex-col gap-7 sm:gap-9"
      >
        {/* ================= HERO SHOWCASE (Matches Visual Reference) ================= */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-4 items-center animate-fade-up">
          {/* Left Typography & CTAs */}
          <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#18120B]/90 border border-[#F4A928]/35 text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A928]">
              <Activity className="w-3.5 h-3.5" />
              <span>REIGNITE · LIVE ARENA</span>
            </div>

            <h1 className="leading-[1.02] tracking-tight">
              <span className="block font-display text-4xl sm:text-5xl lg:text-[62px] font-bold text-white">
                Compete Live.
              </span>
              <span className="block font-editorial italic text-5xl sm:text-6xl lg:text-[68px] text-gold-gradient mt-0.5">
                Own the Stage.
              </span>
            </h1>

            <p className="font-editorial italic text-lg sm:text-xl text-[#F3D49B]/90 leading-relaxed max-w-xl mx-auto lg:mx-0 lg:border-l-2 lg:border-[#F4A928] lg:pl-4">
              Beyond the classroom. Into the future — choose your avatar, join with the auditorium PIN, and climb the live podium.
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
              <button
                type="button"
                onClick={focusPinInput}
                className="btn-shimmer h-12 px-6 rounded-full btn-amber-pill text-[#090909] font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Join Live Quiz</span>
              </button>

              <button
                type="button"
                onClick={() => (isHost ? scrollToLineup() : setLoginOpen(true))}
                className="h-12 px-6 rounded-full bg-[#14100C]/90 border border-[#F4A928]/45 hover:border-[#F4A928] text-[#F5F1E8] font-display font-semibold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Monitor className="w-4 h-4 text-[#F4A928]" />
                <span>{isHost ? "Manage Stage" : "Host a Quiz"}</span>
              </button>
            </div>
          </div>

          {/* Right Mascot + Glowing Orbital Halo Ring */}
          <div className="lg:col-span-5 flex items-center justify-center relative py-2 sm:py-4">
            <div className="relative w-60 h-60 sm:w-76 sm:h-76 lg:w-84 lg:h-84 flex items-center justify-center">
              {/* Warm amber orbital aura */}
              <div className="absolute inset-3 rounded-full bg-[#F4A928]/20 blur-3xl pointer-events-none" />
              <div
                className="absolute inset-0 rounded-full border border-dashed border-[#F4A928]/25 pointer-events-none"
                aria-hidden
              />
              <div
                className="absolute inset-4 rounded-full border-2 border-[#F4A928]/70 shadow-[0_0_55px_-6px_rgba(244,169,40,0.65),inset_0_0_32px_-8px_rgba(244,169,40,0.35)] pointer-events-none"
                aria-hidden
              />

              {/* Subtle golden cube accents floating to the left */}
              <div className="hidden sm:block absolute left-1 top-1/2 -translate-y-4 space-y-1.5 opacity-80 pointer-events-none">
                <span className="block w-2.5 h-2.5 rounded-[3px] bg-[#F4A928] shadow-[0_0_12px_#F4A928]" />
                <span className="block w-1.5 h-1.5 ml-3 rounded-[2px] bg-[#F3D49B]" />
                <span className="block w-2 h-2 ml-1 rounded-[2px] bg-[#FF981F]" />
              </div>

              {/* Official REIGNITE Mascot (True transparent RGBA cutout, zero rectangular edge) */}
              <img
                src="/brand/mascot-cutout.png"
                alt="REIGNITE Mascot"
                className="relative z-10 w-56 h-56 sm:w-72 sm:h-72 lg:w-80 lg:h-80 object-contain animate-float-slow select-none drop-shadow-[0_22px_34px_rgba(0,0,0,0.92)]"
              />
              {/* Subtle golden stage contact glow beneath mascot feet */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-44 h-4 rounded-full bg-[#F4A928]/35 blur-md pointer-events-none" />
            </div>
          </div>
        </section>

        {/* ================= DUAL MOLTEN GLASS CONSOLE CARDS ================= */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch animate-fade-up">
          {/* Left Card: Join a Live Quiz */}
          <div
            id="join-console"
            className="lg:col-span-5 rounded-3xl glass-amber-card border border-[#F4A928]/45 p-5 sm:p-7 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A928]">
                    For Students &amp; Challengers
                  </p>
                  <h2 className="font-display text-2xl sm:text-[26px] font-bold text-white mt-1">
                    Join a Live Quiz
                  </h2>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#F4A928]/14 border border-[#F4A928]/40 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5 text-[#F4A928]" />
                </div>
              </div>

              <form onSubmit={handleJoinSubmit} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="pin-input"
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#C8BEB0]"
                    >
                      <Gamepad2 className="w-3.5 h-3.5 text-[#F4A928]" />
                      <span>6-Digit Game PIN</span>
                    </label>
                    <span className="text-[11px] font-medium text-[#8C8275] tabular-nums">
                      {pinInput.length} / 6
                    </span>
                  </div>

                  {/* Interactive 6-slot illuminated glass digit tiles */}
                  <div
                    className={`relative rounded-2xl p-2 bg-[#090807]/90 border transition-all ${
                      pinFocused
                        ? "border-[#F4A928] shadow-[0_0_0_3px_rgba(244,169,40,0.2)]"
                        : "border-[#3B2E1E] hover:border-[#F4A928]/60"
                    }`}
                  >
                    <div className="grid grid-cols-6 gap-1.5 sm:gap-2 pointer-events-none">
                      {[0, 1, 2, 3, 4, 5].map((slot) => {
                        const char = pinInput[slot] ?? "";
                        const isCursor = pinFocused && pinInput.length === slot;
                        return (
                          <div
                            key={slot}
                            className={`h-13 sm:h-15 rounded-xl border flex items-center justify-center font-display text-2xl sm:text-3xl font-bold transition-all ${
                              char
                                ? "bg-[#22170C] border-[#F4A928] text-[#F4A928] shadow-[0_0_16px_-6px_rgba(244,169,40,0.65)]"
                                : isCursor
                                ? "bg-[#17120C] border-[#F4A928] text-white"
                                : "bg-[#110E0B] border-[#2C2217] text-[#5C5142]"
                            }`}
                          >
                            {char ? (
                              char
                            ) : isCursor ? (
                              <span className="w-0.5 h-6 bg-[#F4A928] animate-pulse rounded-full" />
                            ) : (
                              "·"
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <input
                      id="pin-input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      aria-label="Enter 6-digit Game PIN"
                      value={pinInput}
                      onFocus={() => setPinFocused(true)}
                      onBlur={() => setPinFocused(false)}
                      onChange={(e) => {
                        setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                        if (joinError) setJoinError("");
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-text"
                    />
                  </div>
                </div>

                {joinError ? (
                  <p className="text-xs sm:text-sm text-[#F07870] font-medium bg-[#2B1212]/80 border border-[#E5534B]/45 rounded-xl px-3.5 py-2">
                    {joinError}
                  </p>
                ) : null}

                <button
                  type="submit"
                  className="btn-shimmer w-full h-13 sm:h-14 rounded-full btn-amber-pill text-[#090909] font-display font-bold text-base sm:text-lg flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99]"
                >
                  <span>Enter Arena</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </form>
            </div>
          </div>

          {/* Right Card: Host Console (Organiser) OR Scheduled Quizzes Lineup (Participant) */}
          <div
            id="scheduled-lineup"
            className="lg:col-span-7 rounded-3xl glass-amber-card border border-[#F4A928]/40 p-5 sm:p-7 flex flex-col justify-between"
          >
            {isHost ? (
              /* ======= AUTHENTICATED ADMIN & HOST CONSOLE ======= */
              <>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-[#5ECE7B]">
                        Authenticated Admin &amp; Host Console
                      </p>
                      <h2 className="font-display text-2xl sm:text-[26px] font-bold text-white mt-1">
                        Launch a Quiz Stage
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void refreshQuizzes()}
                        className="h-9 px-3 rounded-full text-xs font-medium bg-[#17120D] border border-[#3B2E1E] hover:border-[#F4A928]/70 text-[#C8BEB0] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        title="Refresh quiz decks"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            refreshing ? "animate-spin text-[#F4A928]" : ""
                          }`}
                        />
                        <span className="hidden sm:inline">Refresh</span>
                      </button>
                      <Link
                        href="/builder?import=1"
                        className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs font-semibold bg-[#17120D] border border-[#3B2E1E] text-[#F3D49B] hover:border-[#F4A928] transition-colors"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-[#F4A928]" />
                        <span>Import .XLSX</span>
                      </Link>
                      <Link
                        href="/builder"
                        className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs font-bold bg-[#F4A928]/18 border border-[#F4A928]/55 text-[#F4A928] hover:bg-[#F4A928]/28 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>New Deck</span>
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                    {quizzes.map((qz) => {
                      const active = qz.id === selectedQuizId;
                      const estMinutes = Math.max(
                        1,
                        Math.ceil((qz.questionCount * 22) / 60)
                      );
                      const isConfirming = confirmDeleteId === qz.id;
                      return (
                        <div
                          key={qz.id}
                          onClick={() => setSelectedQuizId(qz.id)}
                          className={`group rounded-2xl p-3.5 sm:p-4 border transition-all cursor-pointer flex items-center justify-between gap-3.5 ${
                            active
                              ? "bg-gradient-to-r from-[#281C0E]/95 via-[#1A130B]/95 to-[#120E0B] border-[#F4A928] shadow-[0_0_24px_-10px_rgba(244,169,40,0.55)]"
                              : "bg-[#110D0A]/90 border-[#2D2218] hover:border-[#F4A928]/55"
                          }`}
                        >
                          <QuizWaveThumb active={active} />

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="text-[10px] font-bold uppercase tracking-[0.16em] px-2 py-0.5 rounded-md bg-[#2A1D0F] text-[#F4A928] border border-[#4D3820]">
                                {qz.category}
                              </span>
                              <span className="text-[11px] font-medium text-[#C8BEB0] tabular-nums">
                                {qz.questionCount} Questions
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#8C8275]">
                                <Clock className="w-3 h-3" />~{estMinutes}m
                              </span>
                              {qz.isLive ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#34A853]/20 border border-[#34A853]/50 text-[#5ECE7B]">
                                  <Radio className="w-3 h-3 animate-pulse" />
                                  Live Now
                                </span>
                              ) : null}
                            </div>
                            <h3 className="font-display font-bold text-white text-base sm:text-lg truncate">
                              {qz.title}
                            </h3>
                            {qz.description ? (
                              <p className="text-xs text-[#A5A5A5] line-clamp-1 mt-0.5">
                                {qz.description}
                              </p>
                            ) : null}
                          </div>

                          <div
                            className="shrink-0 flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link
                              href={`/builder?id=${encodeURIComponent(qz.id)}`}
                              className="p-2 rounded-xl bg-[#1A140F] border border-[#36291D] hover:border-[#F4A928] text-[#A5A5A5] hover:text-[#F4A928] transition-colors"
                              title="Edit Quiz Deck"
                            >
                              <Edit3 className="w-4 h-4" />
                            </Link>

                            {isConfirming ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={deletingId === qz.id}
                                  onClick={() => void handleDeleteQuiz(qz.id)}
                                  className="px-2.5 py-1.5 rounded-xl bg-[#E5534B] text-white text-[11px] font-bold cursor-pointer"
                                >
                                  {deletingId === qz.id ? "..." : "Delete"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1.5 rounded-xl bg-[#1D1712] text-[#A5A5A5] text-[11px] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(qz.id)}
                                className="p-2 rounded-xl bg-[#1A140F] border border-[#36291D] hover:border-[#E5534B]/70 text-[#77736C] hover:text-[#F07870] transition-colors cursor-pointer"
                                title="Delete Quiz Deck"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Mascot Reveal Toggle + Launch Stage CTA */}
                <div className="mt-5 pt-4 border-t border-[#F4A928]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                  <label className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-[#100C09]/90 border border-[#33271B] hover:border-[#F4A928]/45 cursor-pointer select-none transition-colors">
                    <input
                      type="checkbox"
                      checked={showMascot}
                      onChange={(e) => setShowMascot(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5.5 bg-[#261E16] border border-[#423424] rounded-full peer peer-checked:bg-[#F4A928] relative transition-colors shrink-0 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-white peer-checked:after:translate-x-4.5 peer-checked:after:bg-[#090909] after:transition-transform" />
                    <div>
                      <span className="block text-xs font-semibold text-[#F5F1E8]">
                        Post-Reveal Mascot Mode
                      </span>
                      <span className="block text-[10px] text-[#8C8275]">
                        {showMascot
                          ? "Mascot unveiled on projector & podium"
                          : "Keep off until keynote Slide 11 unveil"}
                      </span>
                    </div>
                  </label>

                  <button
                    type="button"
                    disabled={launching || !selectedQuizId}
                    onClick={() => void handleLaunchHost()}
                    className="btn-shimmer h-12 px-6 rounded-full bg-[#F5F1E8] hover:bg-white disabled:opacity-50 text-[#090909] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 shadow-[0_12px_30px_-10px_rgba(245,241,232,0.45)]"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{launching ? "Creating Room..." : "Launch Host Stage"}</span>
                  </button>
                </div>

                {hostError ? (
                  <p className="mt-3 text-sm text-[#F07870]">{hostError}</p>
                ) : null}
              </>
            ) : (
              /* ======= PUBLIC PARTICIPANT SCHEDULED QUIZZES LINEUP ======= */
              <>
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                    <div>
                      <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A928]">
                        Official Event Lineup
                      </p>
                      <h2 className="font-display text-2xl sm:text-[26px] font-bold text-white mt-1">
                        Scheduled Quizzes by IEEE CS GITAM
                      </h2>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void refreshQuizzes()}
                        className="h-9 px-3.5 rounded-full text-xs font-medium bg-[#16110D] border border-[#3B2E1E] hover:border-[#F4A928]/70 text-[#D6CEC2] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${
                            refreshing ? "animate-spin text-[#F4A928]" : ""
                          }`}
                        />
                        <span>Refresh Schedule</span>
                      </button>

                      {quizzes.length > 3 ? (
                        <button
                          type="button"
                          onClick={() => setShowAllSchedule((s) => !s)}
                          className="h-9 px-3.5 rounded-full text-xs font-semibold bg-[#1B140D] border border-[#F4A928]/40 hover:border-[#F4A928] text-[#F3D49B] inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span>{showAllSchedule ? "Compact" : "View All"}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {scheduleNotice ? (
                    <div className="mb-3 rounded-2xl bg-[#1D150C] border border-[#F4A928]/45 px-4 py-2.5 text-xs sm:text-sm text-[#F3D49B] animate-pop-in">
                      {scheduleNotice}
                    </div>
                  ) : null}

                  <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                    {displayedPublicQuizzes.length === 0 ? (
                      <div className="rounded-2xl bg-[#100D0A] border border-[#2D2218] p-7 text-center text-sm text-[#A5A5A5]">
                        No quizzes scheduled yet — check back shortly!
                      </div>
                    ) : (
                      displayedPublicQuizzes.map((qz) => {
                        const estMinutes = Math.max(
                          1,
                          Math.ceil((qz.questionCount * 22) / 60)
                        );
                        return (
                          <button
                            key={qz.id}
                            type="button"
                            onClick={() => handleParticipantQuizTap(qz)}
                            className="w-full text-left rounded-2xl p-3.5 sm:p-4 border bg-[#110D0A]/90 border-[#30241A] hover:border-[#F4A928]/75 hover:bg-[#19120B] transition-all flex items-center justify-between gap-3.5 cursor-pointer"
                          >
                            <QuizWaveThumb active={Boolean(qz.isLive)} />

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 mb-1">
                                <span className="text-[10px] font-bold uppercase tracking-[0.16em] px-2.5 py-0.5 rounded-md bg-[#2A1D0F] text-[#F4A928] border border-[#4D3820]">
                                  {qz.category}
                                </span>
                                <span className="text-[11px] font-semibold text-[#E8DFD1] tabular-nums">
                                  {qz.questionCount}{" "}
                                  {qz.questionCount === 1
                                    ? "Question"
                                    : "Questions"}
                                </span>
                                <span className="inline-flex items-center gap-1 text-[11px] text-[#8C8275]">
                                  <Clock className="w-3 h-3" />~{estMinutes} min
                                </span>
                              </div>

                              <h3 className="font-display font-bold text-white text-base sm:text-lg truncate">
                                {qz.title}
                              </h3>
                              {qz.description ? (
                                <p className="text-xs text-[#A5A5A5] line-clamp-1 mt-0.5">
                                  {qz.description}
                                </p>
                              ) : null}
                            </div>

                            <div className="shrink-0">
                              {qz.isLive ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#34A853]/18 border border-[#34A853]/55 text-xs font-bold text-[#5ECE7B] shadow-[0_0_20px_-6px_rgba(52,168,83,0.7)]">
                                  <span className="w-2 h-2 rounded-full bg-[#5ECE7B] animate-pulse" />
                                  Live Now
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#19140E] border border-[#3B2E1E] text-xs font-semibold text-[#C8BEB0]">
                                  <CalendarClock className="w-3.5 h-3.5 text-[#F4A928]" />
                                  Scheduled
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#F4A928]/15 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#A5A5A5]">
                    Questions unlock live on your phone once the host opens a round.
                  </p>
                  <button
                    type="button"
                    onClick={() => setLoginOpen(true)}
                    className="text-xs font-semibold text-[#F3D49B] hover:text-[#F4A928] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>IEEE Organiser Sign In</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </section>

        {/* ================= BOTTOM 3 TELEMETRY PILLARS ================= */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-up">
          <div className="rounded-2xl glass-amber-card border border-[#F4A928]/25 px-5 py-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-[#F4A928]/14 border border-[#F4A928]/45 flex items-center justify-center shrink-0 shadow-[0_0_24px_-6px_rgba(244,169,40,0.65)]">
              <Flame className="w-5 h-5 text-[#F4A928]" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm sm:text-base text-white">
                Streak Bonus
              </h3>
              <p className="text-xs text-[#A5A5A5] mt-0.5">
                Build your winning streak
              </p>
            </div>
          </div>

          <div className="rounded-2xl glass-amber-card border border-[#F4A928]/25 px-5 py-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-[#F4A928]/14 border border-[#F4A928]/45 flex items-center justify-center shrink-0 shadow-[0_0_24px_-6px_rgba(244,169,40,0.65)]">
              <Zap className="w-5 h-5 text-[#F4A928]" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm sm:text-base text-white">
                Fastest Finger
              </h3>
              <p className="text-xs text-[#A5A5A5] mt-0.5">
                Answer. Be First.
              </p>
            </div>
          </div>

          <div className="rounded-2xl glass-amber-card border border-[#F4A928]/25 px-5 py-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-[#F4A928]/14 border border-[#F4A928]/45 flex items-center justify-center shrink-0 shadow-[0_0_24px_-6px_rgba(244,169,40,0.65)]">
              <Trophy className="w-5 h-5 text-[#F3D49B]" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm sm:text-base text-white">
                Live Podium
              </h3>
              <p className="text-xs text-[#A5A5A5] mt-0.5">
                See real-time rankings
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#F4A928]/12 py-5 px-4 sm:px-8 text-center text-[10px] sm:text-[11px] text-[#9E9486] tracking-[0.22em] uppercase">
        REIGNITE · IEEE Computer Society — GITAM · Beyond the Classroom. Into the Future.
      </footer>

      {/* Organiser Login Modal */}
      {loginOpen ? (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-5"
          onClick={() => setLoginOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl glass-amber-card border border-[#F4A928]/50 p-6 sm:p-8 space-y-5 shadow-2xl animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#F4A928]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Host &amp; Admin Access</span>
                </span>
                <h2 className="font-display text-2xl font-bold text-white mt-1">
                  Organiser Sign In
                </h2>
                <p className="text-xs text-[#A5A5A5] mt-1">
                  Sign in with an authorised IEEE CS GITAM email to unlock Quiz Studio and Host controls.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className="p-2 rounded-full bg-[#18140F] border border-[#3B2E1E] text-[#A5A5A5] hover:text-white cursor-pointer"
                aria-label="Close login modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <HostLoginForm
              onSuccess={(email) => {
                setHostEmail(email);
                setLoginOpen(false);
                router.refresh();
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
