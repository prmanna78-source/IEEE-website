"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  Clock,
  Edit3,
  FileSpreadsheet,
  Flame,
  Lock,
  LogOut,
  Play,
  Plus,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { HostLoginForm } from "./HostLoginForm";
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

  const [pinInput, setPinInput] = useState("");
  const [pinFocused, setPinFocused] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [scheduleNotice, setScheduleNotice] = useState("");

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
        ? `"${qz.title}" is LIVE right now — enter the 6-digit PIN from the stage screen on the left!`
        : `"${qz.title}" (${qz.questionCount} questions) is scheduled by IEEE CS GITAM. Enter the PIN once the host opens the stage.`
    );
    document.getElementById("pin-input")?.focus();
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden bg-[#090909]">
      {/* Architectural stage lighting & precision dot grid */}
      <div className="pointer-events-none fixed inset-0 bg-stage-grid opacity-55" />
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(55% 45% at 80% 8%, rgba(244, 169, 40, 0.14), transparent 72%), radial-gradient(45% 40% at 12% 88%, rgba(217, 154, 50, 0.08), transparent 70%)",
        }}
      />

      <header className="relative z-20 border-b border-[#26211A]/90 bg-[#090909]/80 backdrop-blur-xl sticky top-0">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
          <BrandMark />

          {isHost ? (
            <div className="flex items-center gap-2 sm:gap-2.5">
              <span className="hidden lg:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#141310] border border-[#332C20] text-xs font-medium text-[#F3D49B]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#5ECE7B]" />
                <span className="max-w-[190px] truncate">{hostEmail}</span>
              </span>
              <Link
                href="/builder?import=1"
                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#151310] border border-[#2F2A20] hover:border-[#F4A928]/70 text-xs font-semibold text-[#F3D49B] transition-all"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#F4A928]" />
                <span>Import .XLSX</span>
              </Link>
              <Link
                href="/builder"
                className="btn-shimmer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-b from-[#201C16] to-[#151310] border border-[#3B3325] hover:border-[#F4A928] text-xs sm:text-sm font-display font-bold text-white transition-all shadow-lg"
              >
                <Plus className="w-4 h-4 text-[#F4A928]" />
                <span>Quiz Studio</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="p-2 sm:px-3 sm:py-2 rounded-xl bg-[#151310] border border-[#2E2B24] hover:border-[#E5534B]/70 text-xs font-medium text-[#A5A5A5] hover:text-[#F07870] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Sign out from Organiser Console"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#151310] border border-[#322C21] hover:border-[#F4A928]/80 text-xs sm:text-sm font-semibold text-[#F3D49B] hover:text-white transition-all cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-[#F4A928]" />
                <span>Organiser Login</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-9 sm:py-13 flex flex-col gap-9">
        {/* Editorial Keynote Hero */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 animate-fade-up">
          <div className="max-w-3xl space-y-3.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#19150E] border border-[#3B3120] text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A928]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isHost
                  ? "Organiser Command & Stage Controls"
                  : "Participant Arena · IEEE CS GITAM"}
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-tight text-white leading-[1.03]">
              Compete Live.{" "}
              <span className="text-gold-gradient">Own the Stage.</span>
            </h1>
            <p className="font-editorial italic text-xl sm:text-2xl text-[#F3D49B]/90 leading-relaxed">
              Beyond the classroom. Into the future — choose your avatar, join with the auditorium PIN, and climb the live podium.
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-nowrap items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#131210] border border-[#28231B] text-xs font-medium text-[#A5A5A5]">
              <Zap className="w-3.5 h-3.5 text-[#F4A928]" />
              <span>Real-Time SSE Sync</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#131210] border border-[#28231B] text-xs font-medium text-[#A5A5A5]">
              <Users className="w-3.5 h-3.5 text-[#58C9C3]" />
              <span>Custom Player Avatars</span>
            </div>
          </div>
        </section>

        {/* Split Layout: Player PIN Join vs Scheduled Quizzes (Participants) OR Host Console (Organisers) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch animate-fade-up">
          {/* Left: Student Player Join Console */}
          <div className="lg:col-span-5 rounded-3xl surface-gold-card border border-[#423520] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A928]">
                    For Students &amp; Challengers
                  </p>
                  <h2 className="font-display text-2xl sm:text-[26px] font-bold text-white mt-1">
                    Join a Live Quiz
                  </h2>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-[#F4A928]/12 border border-[#F4A928]/35 flex items-center justify-center shadow-[0_0_24px_-6px_rgba(244,169,40,0.5)]">
                  <Users className="w-5 h-5 text-[#F4A928]" />
                </div>
              </div>

              <form onSubmit={handleJoinSubmit} className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <label
                      htmlFor="pin-input"
                      className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A5A5A5]"
                    >
                      6-Digit Game PIN
                    </label>
                    <span className="text-[11px] font-medium text-[#77736C] tabular-nums">
                      {pinInput.length} / 6
                    </span>
                  </div>

                  <div
                    className={`relative rounded-2xl p-2.5 bg-[#090909]/95 border transition-all ${
                      pinFocused
                        ? "border-[#F4A928] shadow-[0_0_0_3px_rgba(244,169,40,0.16)]"
                        : "border-[#332C20] hover:border-[#4D412E]"
                    }`}
                  >
                    <div className="grid grid-cols-6 gap-2 pointer-events-none">
                      {[0, 1, 2, 3, 4, 5].map((slot) => {
                        const char = pinInput[slot] ?? "";
                        const isCursor = pinFocused && pinInput.length === slot;
                        return (
                          <div
                            key={slot}
                            className={`h-14 sm:h-16 rounded-xl border flex items-center justify-center font-display text-2xl sm:text-3xl font-bold transition-all ${
                              char
                                ? "bg-[#1A150C] border-[#F4A928]/60 text-[#F4A928] shadow-[inset_0_1px_0_rgba(244,169,40,0.2)]"
                                : isCursor
                                ? "bg-[#14120E] border-[#F4A928] text-white"
                                : "bg-[#11100E] border-[#25211A] text-[#3A352C]"
                            }`}
                          >
                            {char ? (
                              char
                            ) : isCursor ? (
                              <span className="w-0.5 h-7 bg-[#F4A928] animate-pulse rounded-full" />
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
                  <p className="text-xs sm:text-sm text-[#F07870] font-medium bg-[#2B1212]/70 border border-[#E5534B]/40 rounded-xl px-3.5 py-2">
                    {joinError}
                  </p>
                ) : null}

                <button
                  type="submit"
                  className="btn-shimmer w-full h-14 rounded-2xl bg-gradient-to-r from-[#F4A928] via-[#F7B747] to-[#E59D22] hover:brightness-105 active:scale-[0.99] text-[#090909] font-display font-bold text-lg flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-[0_14px_34px_-12px_rgba(244,169,40,0.65)]"
                >
                  <span>Enter Arena</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </form>
            </div>

            <div className="mt-7 pt-5 border-t border-[#2E271C] grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-[#0D0C0A]/90 border border-[#242018] p-3">
                <Flame className="w-4 h-4 text-[#F4A928] mx-auto mb-1.5" />
                <p className="text-[11px] font-semibold text-[#F5F1E8]">Streak Bonus</p>
                <p className="text-[10px] text-[#77736C] mt-0.5">Hot-hand chain</p>
              </div>
              <div className="rounded-xl bg-[#0D0C0A]/90 border border-[#242018] p-3">
                <Zap className="w-4 h-4 text-[#58C9C3] mx-auto mb-1.5" />
                <p className="text-[11px] font-semibold text-[#F5F1E8]">Fastest Finger</p>
                <p className="text-[10px] text-[#77736C] mt-0.5">Millisecond rank</p>
              </div>
              <div className="rounded-xl bg-[#0D0C0A]/90 border border-[#242018] p-3">
                <Trophy className="w-4 h-4 text-[#F3D49B] mx-auto mb-1.5" />
                <p className="text-[11px] font-semibold text-[#F5F1E8]">Live Podium</p>
                <p className="text-[10px] text-[#77736C] mt-0.5">Avatar spotlight</p>
              </div>
            </div>
          </div>

          {/* Right Panel: EITHER Authenticated Admin/Host Console OR Public Participant Scheduled Quizzes Lineup */}
          {isHost ? (
            <div className="lg:col-span-7 rounded-3xl surface-glass border border-[#3E3524] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#5ECE7B]">
                      Authenticated Admin &amp; Host Console
                    </p>
                    <h2 className="font-display text-2xl sm:text-[26px] font-bold text-white mt-1">
                      Launch a Quiz Stage
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void refreshQuizzes()}
                      className="h-9 px-3 rounded-xl text-xs font-medium bg-[#181714] border border-[#2E2B24] hover:border-[#F4A928]/60 text-[#A5A5A5] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                      title="Refresh quiz decks"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-[#F4A928]" : ""}`}
                      />
                      <span className="hidden sm:inline">Refresh</span>
                    </button>
                    <Link
                      href="/builder?import=1"
                      className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold bg-[#181714] border border-[#2E2B24] text-[#F3D49B] hover:border-[#F4A928] transition-colors"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#F4A928]" />
                      <span>Import .XLSX</span>
                    </Link>
                    <Link
                      href="/builder"
                      className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-bold bg-[#F4A928]/15 border border-[#F4A928]/45 text-[#F4A928] hover:bg-[#F4A928]/25 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New Deck</span>
                    </Link>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-[310px] overflow-y-auto pr-1">
                  {quizzes.map((qz) => {
                    const active = qz.id === selectedQuizId;
                    const estMinutes = Math.max(1, Math.ceil((qz.questionCount * 22) / 60));
                    const isConfirming = confirmDeleteId === qz.id;
                    return (
                      <div
                        key={qz.id}
                        onClick={() => setSelectedQuizId(qz.id)}
                        className={`group rounded-2xl p-4 border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                          active
                            ? "bg-gradient-to-r from-[#241B0D] via-[#19150E] to-[#131210] border-[#F4A928] shadow-[0_0_0_1px_rgba(244,169,40,0.35),0_12px_30px_-14px_rgba(244,169,40,0.4)]"
                            : "bg-[#0D0D0C]/90 border-[#24211B] hover:border-[#4A3E28] hover:bg-[#131210]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span
                              className={`w-2 h-2 rounded-full transition-colors ${
                                active ? "bg-[#F4A928]" : "bg-[#3A352C]"
                              }`}
                            />
                            <span className="text-[10px] font-bold uppercase tracking-[0.16em] px-2 py-0.5 rounded-md bg-[#221D14] text-[#F3D49B] border border-[#3D3321]">
                              {qz.category}
                            </span>
                            <span className="text-[11px] font-medium text-[#A5A5A5] tabular-nums">
                              {qz.questionCount} questions
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#77736C]">
                              <Clock className="w-3 h-3" />~{estMinutes}m
                            </span>
                            {qz.isLive ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#34A853]/18 border border-[#34A853]/45 text-[#5ECE7B]">
                                <Radio className="w-3 h-3 animate-pulse" />
                                Live Room
                              </span>
                            ) : null}
                          </div>
                          <h3 className="font-display font-bold text-white text-base sm:text-lg truncate">
                            {qz.title}
                          </h3>
                          {qz.description ? (
                            <p className="text-xs text-[#A5A5A5] line-clamp-1 mt-1">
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
                            className="p-2.5 rounded-xl bg-[#181714] border border-[#2E2B24] hover:border-[#F4A928] text-[#A5A5A5] hover:text-[#F4A928] transition-colors"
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
                                className="px-2.5 py-2 rounded-xl bg-[#E5534B] text-white text-[11px] font-bold cursor-pointer"
                              >
                                {deletingId === qz.id ? "..." : "Delete"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-2 rounded-xl bg-[#1A1917] text-[#A5A5A5] text-[11px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(qz.id)}
                              className="p-2.5 rounded-xl bg-[#181714] border border-[#2E2B24] hover:border-[#E5534B]/70 text-[#77736C] hover:text-[#F07870] transition-colors cursor-pointer"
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

              {/* Post-reveal Mascot toggle + Launch Button */}
              <div className="mt-6 pt-5 border-t border-[#26221B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <label className="flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl bg-[#0D0C0A] border border-[#27231B] hover:border-[#3E3526] cursor-pointer select-none transition-colors">
                  <input
                    type="checkbox"
                    checked={showMascot}
                    onChange={(e) => setShowMascot(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-[#24221E] border border-[#3A3429] rounded-full peer peer-checked:bg-[#F4A928] relative transition-colors shrink-0 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4.5 after:h-4.5 after:rounded-full after:bg-white peer-checked:after:translate-x-5 peer-checked:after:bg-[#090909] after:transition-transform" />
                  <div>
                    <span className="block text-xs sm:text-sm font-semibold text-[#F5F1E8]">
                      Post-Reveal Mascot Mode
                    </span>
                    <span className="block text-[11px] text-[#77736C]">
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
                  className="btn-shimmer h-14 px-7 rounded-2xl bg-[#F5F1E8] hover:bg-white disabled:opacity-50 text-[#090909] font-display font-bold text-base inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer shrink-0 shadow-[0_14px_34px_-14px_rgba(245,241,232,0.45)]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{launching ? "Creating Room..." : "Launch Host Stage"}</span>
                </button>
              </div>

              {hostError ? (
                <p className="mt-3 text-sm text-[#F07870]">{hostError}</p>
              ) : null}
            </div>
          ) : (
            /* Public Participant Showcase: Scheduled Quizzes by IEEE CS GITAM (read-only, zero host/studio access) */
            <div className="lg:col-span-7 rounded-3xl surface-glass border border-[#2E2B24] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A928]">
                      Official Event Lineup
                    </p>
                    <h2 className="font-display text-2xl sm:text-[26px] font-bold text-white mt-1">
                      Scheduled Quizzes by IEEE CS GITAM
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => void refreshQuizzes()}
                    className="h-9 px-3.5 rounded-xl text-xs font-medium bg-[#181714] border border-[#2E2B24] hover:border-[#F4A928]/60 text-[#A5A5A5] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-[#F4A928]" : ""}`}
                    />
                    <span>Refresh Schedule</span>
                  </button>
                </div>

                {scheduleNotice ? (
                  <div className="mb-4 rounded-2xl bg-[#1A150C] border border-[#47381D] px-4 py-3 text-xs sm:text-sm text-[#F3D49B] animate-pop-in">
                    {scheduleNotice}
                  </div>
                ) : null}

                <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                  {quizzes.length === 0 ? (
                    <div className="rounded-2xl bg-[#0D0C0A] border border-[#24211B] p-8 text-center text-sm text-[#A5A5A5]">
                      No quizzes scheduled yet — check back shortly!
                    </div>
                  ) : (
                    quizzes.map((qz) => {
                      const estMinutes = Math.max(
                        1,
                        Math.ceil((qz.questionCount * 22) / 60)
                      );
                      return (
                        <button
                          key={qz.id}
                          type="button"
                          onClick={() => handleParticipantQuizTap(qz)}
                          className="w-full text-left rounded-2xl p-4 sm:p-5 border bg-[#0E0D0B]/95 border-[#27231C] hover:border-[#F4A928]/65 hover:bg-[#151310] transition-all flex items-center justify-between gap-4 cursor-pointer"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span className="text-[10px] font-bold uppercase tracking-[0.16em] px-2.5 py-0.5 rounded-md bg-[#221D14] text-[#F3D49B] border border-[#3D3321]">
                                {qz.category}
                              </span>
                              <span className="text-[11px] font-semibold text-[#F4A928] tabular-nums">
                                {qz.questionCount}{" "}
                                {qz.questionCount === 1 ? "question" : "questions"}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] text-[#77736C]">
                                <Clock className="w-3 h-3" />~{estMinutes}m
                              </span>
                            </div>

                            <h3 className="font-display font-bold text-white text-base sm:text-lg truncate">
                              {qz.title}
                            </h3>
                            {qz.description ? (
                              <p className="text-xs text-[#A5A5A5] line-clamp-2 mt-1">
                                {qz.description}
                              </p>
                            ) : null}
                          </div>

                          <div className="shrink-0">
                            {qz.isLive ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#34A853]/18 border border-[#34A853]/55 text-xs font-bold text-[#5ECE7B]">
                                <Radio className="w-3.5 h-3.5 animate-pulse" />
                                Live Now
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#181612] border border-[#2E2920] text-xs font-semibold text-[#A5A5A5]">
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

              <div className="mt-6 pt-5 border-t border-[#26221B] flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#A5A5A5]">
                  Questions appear live on your screen as soon as the host starts the round.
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
            </div>
          )}
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#1D1A15] py-5 px-5 sm:px-8 text-center text-[11px] text-[#77736C] tracking-[0.18em] uppercase">
        REIGNITE · IEEE Computer Society — GITAM · Beyond the Classroom. Into the Future.
      </footer>

      {/* Organiser Login Modal */}
      {loginOpen ? (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-5"
          onClick={() => setLoginOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl surface-gold-card border border-[#473820] p-6 sm:p-8 space-y-5 shadow-2xl animate-pop-in"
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
                  Sign in with an authorised IEEE CS GITAM email to unlock Quiz Studio and the Host Stage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className="p-2 rounded-xl bg-[#181612] border border-[#2F2A20] text-[#A5A5A5] hover:text-white cursor-pointer"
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
