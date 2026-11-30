"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Edit3,
  Flame,
  Plus,
  Play,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import type { QuizSummary } from "@/lib/types";

export function HomePortal({ initialQuizzes }: { initialQuizzes: QuizSummary[] }) {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<QuizSummary[]>(initialQuizzes);
  const [pinInput, setPinInput] = useState("");
  const [joinError, setJoinError] = useState("");
  const [selectedQuizId, setSelectedQuizId] = useState(
    initialQuizzes[0]?.id ?? ""
  );
  const [showMascot, setShowMascot] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [hostError, setHostError] = useState("");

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
    try {
      const res = await fetch("/api/quizzes", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { quizzes: QuizSummary[] };
        setQuizzes(data.quizzes);
      }
    } catch {
      // ignore transient refresh failure
    }
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Subtle architectural radial lighting */}
      <div
        className="pointer-events-none fixed inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(60% 45% at 78% 15%, rgba(244, 169, 40, 0.11), transparent 70%), radial-gradient(45% 40% at 15% 85%, rgba(217, 154, 50, 0.06), transparent 70%)",
        }}
      />

      <header className="relative z-10 border-b border-[#242019] bg-[#090909]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
          <BrandMark />
          <div className="flex items-center gap-3">
            <Link
              href="/builder"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#161616] border border-[#2E2B24] hover:border-[#F4A928]/70 text-sm font-medium text-[#F5F1E8] transition-colors"
            >
              <Plus className="w-4 h-4 text-[#F4A928]" />
              <span>Quiz Builder</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-14 flex flex-col gap-10">
        {/* Editorial Hero */}
        <section className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F4A928]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Interactive Auditorium Arena</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.06]">
            Compete Live.{" "}
            <span className="text-[#F4A928]">Climb the Board.</span>
          </h1>
          <p className="font-editorial italic text-xl sm:text-2xl text-[#F3D49B]">
            Beyond the classroom. Into the future — real-time campus quizzes with speed scoring, streaks &amp; live standings.
          </p>
        </section>

        {/* Two Primary Action Cards: Player Join vs Host Launch */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Player Join */}
          <div className="lg:col-span-5 rounded-2xl bg-[#141414] border border-[#2E2B24] p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F4A928]">
                  For Students &amp; Players
                </p>
                <h2 className="font-display text-2xl font-bold text-white mt-1">
                  Join a Live Quiz
                </h2>
              </div>
              <div className="w-11 h-11 rounded-xl bg-[#F4A928]/10 border border-[#F4A928]/30 flex items-center justify-center">
                <Users className="w-5 h-5 text-[#F4A928]" />
              </div>
            </div>

            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="pin-input"
                  className="block text-xs font-medium uppercase tracking-[0.14em] text-[#A5A5A5] mb-2"
                >
                  6-Digit Game PIN
                </label>
                <input
                  id="pin-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                    if (joinError) setJoinError("");
                  }}
                  className="w-full h-16 px-4 rounded-xl bg-[#090909] border border-[#353027] focus:border-[#F4A928] focus:outline-none text-center font-display text-3xl sm:text-4xl font-bold tracking-[0.28em] text-white placeholder:text-[#3A352C] transition-colors"
                />
              </div>

              {joinError ? (
                <p className="text-sm text-[#F07870] font-medium">{joinError}</p>
              ) : null}

              <button
                type="submit"
                className="w-full h-14 rounded-xl bg-[#F4A928] hover:bg-[#f7b747] active:scale-[0.99] text-[#090909] font-display font-bold text-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Enter Arena</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#26221B] grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-[#0D0D0D] border border-[#221F19] p-2.5">
                <Flame className="w-4 h-4 text-[#F4A928] mx-auto mb-1" />
                <p className="text-[11px] text-[#A5A5A5]">Answer Streaks</p>
              </div>
              <div className="rounded-lg bg-[#0D0D0D] border border-[#221F19] p-2.5">
                <Sparkles className="w-4 h-4 text-[#F4A928] mx-auto mb-1" />
                <p className="text-[11px] text-[#A5A5A5]">Speed Bonus</p>
              </div>
              <div className="rounded-lg bg-[#0D0D0D] border border-[#221F19] p-2.5">
                <Trophy className="w-4 h-4 text-[#F4A928] mx-auto mb-1" />
                <p className="text-[11px] text-[#A5A5A5]">Live Podium</p>
              </div>
            </div>
          </div>

          {/* Right: Host Launcher & Quiz Library */}
          <div className="lg:col-span-7 rounded-2xl bg-[#141414] border border-[#2E2B24] p-6 sm:p-8 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#F4A928]">
                  For Organisers &amp; Stage Hosts
                </p>
                <h2 className="font-display text-2xl font-bold text-white mt-1">
                  Launch a Quiz Room
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void refreshQuizzes()}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1C1C1C] border border-[#2E2B24] hover:border-[#F4A928]/50 text-[#A5A5A5] hover:text-white transition-colors cursor-pointer"
                >
                  Refresh
                </button>
                <Link
                  href="/builder"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#1C1C1C] border border-[#2E2B24] text-[#F3D49B] hover:border-[#F4A928] transition-colors"
                >
                  <span>Import .XLSX</span>
                </Link>
                <Link
                  href="/builder"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#F4A928]/15 border border-[#F4A928]/40 text-[#F4A928] hover:bg-[#F4A928]/25 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Quiz
                </Link>
              </div>
            </div>

            <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
              {quizzes.map((qz) => {
                const active = qz.id === selectedQuizId;
                return (
                  <div
                    key={qz.id}
                    onClick={() => setSelectedQuizId(qz.id)}
                    className={`rounded-xl p-4 border transition-all cursor-pointer flex items-start justify-between gap-4 ${
                      active
                        ? "bg-[#1C170E] border-[#F4A928] shadow-[0_0_0_1px_rgba(244,169,40,0.3)]"
                        : "bg-[#0E0E0E] border-[#26221B] hover:border-[#4A3E28]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] px-2 py-0.5 rounded bg-[#221E16] text-[#F3D49B] border border-[#3D3321]">
                          {qz.category}
                        </span>
                        <span className="text-xs text-[#A5A5A5]">
                          {qz.questionCount} questions
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-white text-base sm:text-lg truncate">
                        {qz.title}
                      </h3>
                      {qz.description ? (
                        <p className="text-xs sm:text-sm text-[#A5A5A5] line-clamp-2 mt-1">
                          {qz.description}
                        </p>
                      ) : null}
                    </div>
                    <Link
                      href={`/builder?id=${encodeURIComponent(qz.id)}`}
                      onClick={(e) => e.stopPropagation()}
                      className="shrink-0 p-2 rounded-lg bg-[#1A1A1A] border border-[#2E2B24] hover:border-[#F4A928]/60 text-[#A5A5A5] hover:text-[#F4A928] transition-colors"
                      title="Edit Quiz"
                    >
                      <Edit3 className="w-4 h-4" />
                    </Link>
                  </div>
                );
              })}
            </div>

            {/* Post-reveal Mascot toggle + Launch Button */}
            <div className="mt-6 pt-5 border-t border-[#26221B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showMascot}
                  onChange={(e) => setShowMascot(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[#242424] border border-[#383329] rounded-full peer peer-checked:bg-[#F4A928] relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4.5 after:h-4.5 after:rounded-full after:bg-white peer-checked:after:translate-x-5 peer-checked:after:bg-[#090909] after:transition-transform" />
                <div>
                  <span className="block text-sm font-medium text-[#F5F1E8]">
                    Post-Reveal Mascot Mode
                  </span>
                  <span className="block text-[11px] text-[#A5A5A5]">
                    Keep off before Slide 11 mascot unveil
                  </span>
                </div>
              </label>

              <button
                type="button"
                disabled={launching || !selectedQuizId}
                onClick={() => void handleLaunchHost()}
                className="h-13 px-6 rounded-xl bg-white hover:bg-[#F5F1E8] disabled:opacity-50 text-[#090909] font-display font-bold text-base inline-flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{launching ? "Creating Room..." : "Launch Host Stage"}</span>
              </button>
            </div>

            {hostError ? (
              <p className="mt-3 text-sm text-[#F07870]">{hostError}</p>
            ) : null}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[#201D18] py-5 px-5 sm:px-8 text-center text-xs text-[#77736C] tracking-[0.14em] uppercase">
        REIGNITE · IEEE Computer Society — GITAM · Live Auditorium Quiz System
      </footer>
    </div>
  );
}

