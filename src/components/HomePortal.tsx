"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  Edit3,
  FileSpreadsheet,
  Flame,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { HostLoginForm } from "./HostLoginForm";
import { QuizBannerSlot } from "./QuizBannerSlot";
import { Masthead } from "./Masthead";
import { StageBackdrop } from "./StageBackdrop";
import type { QuizSummary } from "@/lib/types";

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

  useEffect(() => {
    setQuizzes(initialQuizzes);
  }, [initialQuizzes]);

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
      setJoinError("Enter the 6-digit PIN shown on the projector");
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
        ? `${qz.title} is live. Enter the 6-digit PIN from the projector to join.`
        : `${qz.title} has ${qz.questionCount} questions. The PIN shows up on the projector when the host opens the stage.`
    );
    focusPinInput();
  }

  const displayedPublicQuizzes =
    showAllSchedule || quizzes.length <= 3 ? quizzes : quizzes.slice(0, 3);

  const navLink =
    "whitespace-nowrap h-8 px-3.5 rounded-lg inline-flex items-center gap-2 font-display text-sm font-medium text-[#b8b0a3] hover:text-[#efe9de] hover:bg-[#F4A928]/10 transition-colors cursor-pointer";
  const quietBtn =
    "h-9 px-3.5 rounded-lg inline-flex items-center gap-2 font-display text-sm font-medium text-[#d2cabd] hover:text-[#efe9de] bg-[#1b1814] border border-[#F4A928]/20 hover:border-[#F4A928]/55 transition-all cursor-pointer";
  const iconBtn =
    "w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#9b9387] hover:text-[#FFD480] bg-[#1b1814] border border-[#F4A928]/20 hover:border-[#F4A928]/55 transition-all cursor-pointer";

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0b0a] relative isolate">
      <StageBackdrop flux="hero" />
      <header className="sticky top-0 z-30 border-b border-[#F4A928]/18 bg-[#0c0b0a]/82 backdrop-blur-xl">
        <div className="page-wrap h-16 flex items-center justify-between gap-4">
          <BrandMark />

          <nav className="hidden lg:flex items-center gap-1 px-1.5 py-1 rounded-xl bg-[#151310]/85 border border-[#F4A928]/18">
            <button type="button" onClick={focusPinInput} className={navLink}>
              Join
            </button>
            <button type="button" onClick={scrollToLineup} className={navLink}>
              {isHost ? "Host stage" : "Quizzes"}
            </button>
            {isHost ? (
              <>
                <Link href="/builder" className={navLink}>
                  Quiz studio
                </Link>
                <Link href="/builder?import=1" className={navLink}>
                  Import .xlsx
                </Link>
              </>
            ) : null}
          </nav>

          <div className="flex items-center gap-2.5">
            {isHost ? (
              <>
                <Link href="/builder" className={`lg:hidden ${quietBtn}`}>
                  <Plus className="w-4 h-4 text-[#F4A928]" strokeWidth={1.5} />
                  <span>Studio</span>
                </Link>
                <span
                  className="hidden sm:inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-[#171410] border border-[#F4A928]/35 text-xs text-[#efe9de]"
                  title={hostEmail ?? undefined}
                >
                  <span className="w-6 h-6 rounded-full btn-amber-pill text-[#100e0c] font-tech font-bold text-[10px] flex items-center justify-center">
                    {hostMonogram}
                  </span>
                  <span className="max-w-[160px] truncate hidden xl:inline font-mono">
                    {hostEmail}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className={navLink}
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.5} />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="whitespace-nowrap h-9 px-4 rounded-xl bg-[#16130F] border border-[#F4A928]/38 hover:border-[#F4A928] text-[#F3D49B] hover:text-white font-display font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition-all cursor-pointer shadow-[0_0_24px_-10px_rgba(244,169,40,0.45)]"
              >
                Organiser login
              </button>
            )}
          </div>
        </div>
      </header>

      <main
        id="top"
        className="flex-1 page-wrap pb-16 flex flex-col gap-16 sm:gap-24"
      >
        <div className="flex flex-col gap-12 sm:gap-16">
        {/* Poster: the wordmark and the fox carry the event */}
        <Masthead />

        {/* Join: the PIN is the front door */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-end">
          <div className="lg:col-span-6">
            <div className="w-fit max-w-full">
            <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F4A928] mb-2">
              01 // LIVE ACCESS TERMINAL
            </p>
            <h2 className="font-display font-bold text-[30px] leading-[1.1] sm:text-[40px] tracking-tight text-[#efe9de] sm:whitespace-nowrap">
              Got the PIN?<br className="max-sm:hidden" />{" "}
              <span className="text-gold-gradient">Join from your phone</span>
            </h2>
            {/* w-0 + min-w-full: the paragraph takes the heading's width, never its own */}
            <p className="mt-4 w-0 min-w-full text-base sm:text-lg leading-7 text-[#b8b0a3] text-justify hyphens-auto border-l-2 border-[#F4A928]/60 pl-4">
              Type the six digits shown on the projector and pick an avatar. A right answer scores more the faster you tap it.
            </p>
            </div>
          </div>
          <div className="lg:col-span-6">
            <form
              id="join-console"
              onSubmit={handleJoinSubmit}
              className="w-full rounded-2xl glass-amber-card hud-corners border border-[#F4A928]/35 p-4 sm:p-6"
            >
              <div className="flex items-baseline justify-between mb-2.5">
                <label
                  htmlFor="pin-input"
                  className="font-mono-tech text-xs uppercase tracking-[0.18em] text-[#d2cabd]"
                >
                  Game PIN
                </label>
                <span className="font-mono-tech text-xs text-[#F3D49B] bg-[#16130F] border border-[#F4A928]/25 px-2 py-0.5 rounded-md">
                  {pinInput.length}/6
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                {/* Cyber scoreboard: six illuminated digit cells over one invisible input */}
                <div
                  className={`relative flex-1 rounded-xl p-1.5 bg-[#090807] border transition-all ${
                    pinFocused
                      ? "border-[#F4A928] shadow-[0_0_26px_-8px_rgba(244,169,40,0.65)]"
                      : "border-[#F4A928]/20 hover:border-[#F4A928]/50"
                  }`}
                >
                  <div className="grid grid-cols-6 gap-1.5 pointer-events-none">
                    {[0, 1, 2, 3, 4, 5].map((slot) => {
                      const char = pinInput[slot] ?? "";
                      const isCursor = pinFocused && pinInput.length === slot;
                      return (
                        <div
                          key={slot}
                          className={`score-cell h-14 sm:h-18 rounded-lg flex items-center justify-center text-[28px] sm:text-[40px] leading-none transition-all ${
                            char
                              ? "border-[#F4A928]/70 text-[#FFD37A] shadow-[0_0_16px_-4px_rgba(244,169,40,0.65)]"
                              : isCursor
                              ? "border-[#F4A928]/60 text-[#efe9de]"
                              : "text-[#3d3730]"
                          }`}
                        >
                          {char ? (
                            char
                          ) : isCursor ? (
                            <span className="w-4 h-0.5 mt-6 bg-[#F4A928] animate-pulse shadow-[0_0_10px_#F4A928]" />
                          ) : (
                            "0"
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

                <button
                  type="submit"
                  className="btn-shimmer btn-amber-pill tactile-pad border border-[#FFE19E]/30 border-b-[#9A5B09] h-14 sm:h-auto px-8 rounded-xl font-display font-bold uppercase tracking-wider text-base sm:text-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Join</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
                </button>
              </div>

              {joinError ? (
                <p className="mt-3 text-sm text-[#e5484d]">{joinError}</p>
              ) : null}

              <p className="mt-5 text-sm text-[#8a847a]">
                Running the event?{" "}
                <button
                  type="button"
                  onClick={() => (isHost ? scrollToLineup() : setLoginOpen(true))}
                  className="text-[#F3D49B] underline decoration-[#F4A928]/45 underline-offset-4 hover:text-white hover:decoration-[#F4A928] transition-colors cursor-pointer"
                >
                  {isHost ? "Open the host stage" : "Host a quiz"}
                </button>
              </p>
            </form>
          </div>
        </section>

        {/* Compact Game Engine Telemetry Modules */}
        <section
          aria-label="Game mechanics"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 animate-fade-up"
        >
          <div className="rounded-2xl surface-glass hud-corners tech-scan-card hud-scanlines border border-[#F4A928]/25 px-4 py-3.5 flex items-center gap-3.5">
            <div className="clip-chamfer w-10 h-10 bg-[#F4A928]/15 border border-[#F4A928]/45 flex items-center justify-center shrink-0 shadow-[0_0_20px_-6px_rgba(244,169,40,0.65)]">
              <Zap className="w-4.5 h-4.5 text-[#FFD37A]" />
            </div>
            <div className="min-w-0">
              <p className="font-mono-tech text-[9px] font-semibold uppercase tracking-[0.2em] text-[#F4A928]/90">
                01 // Velocity
              </p>
              <p className="font-display font-bold text-sm text-[#efe9de] truncate">
                Fastest Finger Bonus
              </p>
              <p className="text-xs text-[#9b9387] truncate">
                Speed multiplier per round
              </p>
            </div>
          </div>

          <div className="rounded-2xl surface-glass hud-corners tech-scan-card hud-scanlines border border-[#F4A928]/25 px-4 py-3.5 flex items-center gap-3.5">
            <div className="clip-chamfer w-10 h-10 bg-[#E5534B]/16 border border-[#E5534B]/45 flex items-center justify-center shrink-0 shadow-[0_0_20px_-6px_rgba(229,83,75,0.65)]">
              <Flame className="w-4.5 h-4.5 text-[#FF8C85]" />
            </div>
            <div className="min-w-0">
              <p className="font-mono-tech text-[9px] font-semibold uppercase tracking-[0.2em] text-[#FF8C85]">
                02 // Overdrive
              </p>
              <p className="font-display font-bold text-sm text-[#efe9de] truncate">
                Streak Multiplier
              </p>
              <p className="text-xs text-[#9b9387] truncate">
                Chain hits charge score
              </p>
            </div>
          </div>

          <div className="rounded-2xl surface-glass hud-corners tech-scan-card hud-scanlines border border-[#F4A928]/25 px-4 py-3.5 flex items-center gap-3.5">
            <div className="clip-chamfer w-10 h-10 bg-[#2EA39D]/16 border border-[#2EA39D]/45 flex items-center justify-center shrink-0 shadow-[0_0_20px_-6px_rgba(46,163,157,0.65)]">
              <Trophy className="w-4.5 h-4.5 text-[#63E4DD]" />
            </div>
            <div className="min-w-0">
              <p className="font-mono-tech text-[9px] font-semibold uppercase tracking-[0.2em] text-[#63E4DD]">
                03 // Ranking
              </p>
              <p className="font-display font-bold text-sm text-[#efe9de] truncate">
                Live Projector Podium
              </p>
              <p className="text-xs text-[#9b9387] truncate">
                Real-time hall leaderboard
              </p>
            </div>
          </div>
        </section>
        </div>

        {/* Lineup (students) or host console (organisers) */}
        <section
          id="scheduled-lineup"
          className="rounded-2xl glass-amber-card hud-corners hud-scanlines border border-[#F4A928]/30 p-5 sm:p-7 animate-fade-up"
        >
          {isHost ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
                <div>
                  <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5ECE7B]">
                    02 // ORGANISER STAGE CONTROL
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#efe9de] mt-1">
                    Launch a quiz
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void refreshQuizzes()}
                    className={quietBtn}
                    title="Refresh quizzes"
                  >
                    <RefreshCw
                      className={`w-4 h-4 text-[#F4A928] ${refreshing ? "animate-spin" : ""}`}
                      strokeWidth={1.5}
                    />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                  <Link href="/builder?import=1" className={quietBtn}>
                    <FileSpreadsheet className="w-4 h-4 text-[#F4A928]" strokeWidth={1.5} />
                    <span>Import .xlsx</span>
                  </Link>
                  <Link href="/builder" className={quietBtn}>
                    <Plus className="w-4 h-4 text-[#F4A928]" strokeWidth={1.5} />
                    <span>New quiz</span>
                  </Link>
                </div>
              </div>

              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {quizzes.map((qz) => {
                  const active = qz.id === selectedQuizId;
                  const estMinutes = Math.max(1, Math.ceil((qz.questionCount * 22) / 60));
                  const isConfirming = confirmDeleteId === qz.id;
                  return (
                    <div
                      key={qz.id}
                      onClick={() => setSelectedQuizId(qz.id)}
                      className={`tech-scan-card rounded-xl p-3 sm:p-3.5 border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                        active
                          ? "bg-gradient-to-r from-[#281C0E]/95 via-[#1B150E] to-[#14110D] border-[#F4A928] shadow-[inset_3px_0_0_#F4A928,0_0_24px_-10px_rgba(244,169,40,0.55)]"
                          : "bg-[#12100E]/90 border-[#efe9de]/10 hover:border-[#F4A928]/45"
                      }`}
                    >
                      <QuizBannerSlot
                        quizId={qz.id}
                        quizTitle={qz.title}
                        bannerUrl={qz.bannerUrl}
                        active={active}
                        editable
                        onBannerSaved={(nextUrl) => {
                          setQuizzes((prev) =>
                            prev.map((item) =>
                              item.id === qz.id ? { ...item, bannerUrl: nextUrl } : item
                            )
                          );
                          setHostError("");
                        }}
                        onError={(msg) => setHostError(msg)}
                      />

                      <div className="min-w-0 flex-1">
                        <h3 className="font-display font-medium text-[#efe9de] text-base sm:text-lg truncate">
                          {qz.title}
                        </h3>
                        <p className="mt-1 font-mono text-xs text-[#8a847a] flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>{qz.category}</span>
                          <span>{qz.questionCount} questions</span>
                          <span>~{estMinutes} min</span>
                          {qz.isLive ? (
                            <span className="inline-flex items-center gap-1.5 text-[#4cc38a]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
                              Live now
                            </span>
                          ) : null}
                        </p>
                        {qz.description ? (
                          <p className="text-sm text-[#aaa398] line-clamp-1 mt-1">
                            {qz.description}
                          </p>
                        ) : null}
                      </div>

                      <div
                        className="shrink-0 flex items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Link
                          href={`/builder?id=${encodeURIComponent(qz.id)}`}
                          className={iconBtn}
                          title="Edit quiz"
                        >
                          <Edit3 className="w-4 h-4" strokeWidth={1.5} />
                        </Link>

                        {isConfirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === qz.id}
                              onClick={() => void handleDeleteQuiz(qz.id)}
                              className="h-9 px-3 rounded-lg bg-[#e5484d] text-white text-sm cursor-pointer"
                            >
                              {deletingId === qz.id ? "Deleting" : "Delete"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="h-9 px-3 rounded-lg text-[#aaa398] hover:text-[#efe9de] text-sm cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(qz.id)}
                            className={`${iconBtn} hover:text-[#e5484d]`}
                            title="Delete quiz"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 pt-5 border-t border-[#efe9de]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showMascot}
                    onChange={(e) => setShowMascot(e.target.checked)}
                    className="sr-only peer"
                  />
                  <span className="w-9 h-5 bg-[#262421] border border-[#efe9de]/10 rounded-full peer-checked:bg-[#F4A928] peer-checked:border-[#F4A928] relative transition-colors shrink-0 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-3.5 after:h-3.5 after:rounded-full after:bg-[#efe9de] peer-checked:after:translate-x-4 peer-checked:after:bg-[#12110f] after:transition-transform peer-focus-visible:outline-2 peer-focus-visible:outline-[#F4A928]" />
                  <span>
                    <span className="block text-sm text-[#efe9de]">Show the fox</span>
                    <span className="block text-xs text-[#8a847a]">
                      {showMascot
                        ? "Mascot appears on the projector and podium"
                        : "Hidden until the keynote reveal on slide 11"}
                    </span>
                  </span>
                </label>

                <button
                  type="button"
                  disabled={launching || !selectedQuizId}
                  onClick={() => void handleLaunchHost()}
                  className="btn-shimmer btn-amber-pill h-11 px-6 rounded-xl disabled:opacity-50 font-display font-bold tracking-wide text-sm inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 active:scale-[0.98]"
                >
                  <Play className="w-4 h-4 fill-current" strokeWidth={1.5} />
                  <span>{launching ? "Creating room" : "Launch host stage"}</span>
                </button>
              </div>

              {hostError ? <p className="mt-3 text-sm text-[#e5484d]">{hostError}</p> : null}
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
                <div>
                  <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F4A928]">
                    02 // TONIGHT&apos;S LINEUP
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#efe9de] mt-1">
                    Quizzes from IEEE CS GITAM
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void refreshQuizzes()}
                    className={quietBtn}
                  >
                    <RefreshCw
                      className={`w-4 h-4 text-[#F4A928] ${refreshing ? "animate-spin" : ""}`}
                      strokeWidth={1.5}
                    />
                    <span>Refresh</span>
                  </button>
                  {quizzes.length > 3 ? (
                    <button
                      type="button"
                      onClick={() => setShowAllSchedule((s) => !s)}
                      className={quietBtn}
                    >
                      <span>{showAllSchedule ? "Show fewer" : "Show all"}</span>
                      <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  ) : null}
                </div>
              </div>

              {scheduleNotice ? (
                <p className="mb-4 rounded-xl bg-[#1D160E] border border-[#F4A928]/40 px-4 py-3 text-sm text-[#F3D49B] animate-pop-in">
                  {scheduleNotice}
                </p>
              ) : null}

              <div className="ruled border-y border-[#F4A928]/15 max-h-[400px] overflow-y-auto">
                {displayedPublicQuizzes.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[#aaa398]">
                    Nothing scheduled yet. Check back closer to the event
                  </p>
                ) : (
                  displayedPublicQuizzes.map((qz) => {
                    const estMinutes = Math.max(1, Math.ceil((qz.questionCount * 22) / 60));
                    return (
                      <button
                        key={qz.id}
                        type="button"
                        onClick={() => handleParticipantQuizTap(qz)}
                        className="tech-scan-card group w-full text-left py-4 px-2 sm:px-3 rounded-xl hover:bg-[#191510]/85 transition-colors flex items-center justify-between gap-4 sm:gap-6 cursor-pointer"
                      >
                        <QuizBannerSlot
                          quizId={qz.id}
                          quizTitle={qz.title}
                          bannerUrl={qz.bannerUrl}
                          active={Boolean(qz.isLive)}
                        />

                        <div className="min-w-0 flex-1">
                          <h3 className="font-display font-bold text-[#efe9de] group-hover:text-white text-lg sm:text-xl truncate transition-colors">
                            {qz.title}
                          </h3>
                          <p className="mt-2 font-mono-tech text-xs text-[#9b9387] flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="px-2 py-0.5 rounded bg-[#221A10] border border-[#F4A928]/30 text-[#F4A928] text-[10px] font-semibold uppercase tracking-wider">
                              {qz.category}
                            </span>
                            <span>
                              {qz.questionCount} {qz.questionCount === 1 ? "question" : "questions"}
                            </span>
                            <span>~{estMinutes} min</span>
                          </p>
                          {qz.description ? (
                            <p className="text-sm text-[#b8b0a3] line-clamp-1 mt-1">
                              {qz.description}
                            </p>
                          ) : null}
                        </div>

                        <span className="shrink-0 hidden sm:inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-wider">
                          {qz.isLive ? (
                            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#34A853]/16 border border-[#4cc38a]/50 text-[#4cc38a] shadow-[0_0_18px_-6px_rgba(76,195,138,0.6)]">
                              <span className="w-2 h-2 rounded-full bg-[#4cc38a] animate-pulse" />
                              Live now
                            </span>
                          ) : (
                            <span className="text-[#9b9387] group-hover:text-[#FFD480] transition-colors inline-flex items-center gap-1.5">
                              Scheduled
                              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <p className="mt-4 font-mono-tech text-xs text-[#8a847a]">
                Questions appear on your phone the moment the host opens a round.
              </p>
            </>
          )}
        </section>

      </main>

      <footer className="border-t border-[#F4A928]/15 bg-[#0a0908]/65">
        <div className="page-wrap py-6 flex flex-col sm:flex-row gap-2 justify-between font-mono-tech text-xs uppercase tracking-[0.14em] text-[#8a847a]">
          <span>REIGNITE // LIVE QUIZ</span>
          <span>Beyond the classroom. Into the future</span>
        </div>
      </footer>

      {loginOpen ? (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLoginOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl glass-amber-card hud-corners border border-[#F4A928]/45 p-6 sm:p-8 space-y-6 shadow-[0_24px_64px_rgba(0,0,0,0.75)] animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.2em] text-[#F4A928]">
                  IEEE CS // ORGANISER GATE
                </p>
                <h2 className="font-display text-2xl font-bold text-[#efe9de] mt-1">
                  Organiser sign in
                </h2>
                <p className="text-sm text-[#b8b0a3] mt-2">
                  Use an authorised IEEE CS GITAM email to open the quiz studio and host controls.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className={iconBtn}
                aria-label="Close sign in"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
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
