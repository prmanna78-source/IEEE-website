"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Edit3,
  FileSpreadsheet,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { HostLoginForm } from "./HostLoginForm";
import { QuizBannerSlot } from "./QuizBannerSlot";
import { Masthead } from "./Masthead";
import SlideCommit from "./SlideCommit";
import { StageBackdrop } from "./StageBackdrop";
import { JoinCard } from "./home/JoinCard";
import { HostConsole } from "./home/HostConsole";
import { PublicLineup } from "./home/PublicLineup";
import { focusPinInput, scrollToLineup } from "./home/dom";
import { iconBtn, quietBtn } from "./home/buttons";
import type { QuizSummary } from "@/lib/types";
import { PALETTE } from "@/lib/palette";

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


  const [refreshing, setRefreshing] = useState(false);

  const isHost = Boolean(hostEmail);
  const hostMonogram = hostEmail
    ? hostEmail.split("@")[0].slice(0, 2).toUpperCase()
    : "";






  async function refreshQuizzes() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/quizzes", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { quizzes: QuizSummary[] };
        setQuizzes(data.quizzes);
      }
    } catch {
      // ignore transient refresh failure
    } finally {
      setTimeout(() => setRefreshing(false), 300);
    }
  }


  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setHostEmail(null);
    router.refresh();
  }



  const navLink =
    "whitespace-nowrap h-8 px-3.5 rounded-lg inline-flex items-center gap-2 font-display text-sm font-medium text-champagne hover:text-ivory hover:bg-gold/10 transition-colors cursor-pointer";

  return (
    <div className="min-h-screen flex flex-col bg-hall relative isolate">
      <StageBackdrop waves="hero" />
      <header className="sticky top-0 z-30 border-b border-gold/18 bg-hall/82 backdrop-blur-xl">
        <div className="page-wrap h-16 flex items-center justify-between gap-4">
          <BrandMark />

          <nav className="hidden lg:flex items-center gap-1 px-1.5 py-1 rounded-xl bg-card/85 border border-gold/18">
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
                  <Plus className="w-4 h-4 text-gold" strokeWidth={1.5} />
                  <span>Studio</span>
                </Link>
                <span
                  className="hidden sm:inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-card border border-gold/35 text-xs text-ivory"
                  title={hostEmail ?? undefined}
                >
                  <span className="w-6 h-6 rounded-full btn-amber-pill text-deep font-tech font-bold text-[10px] flex items-center justify-center">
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
                className="whitespace-nowrap h-9 px-4 rounded-xl bg-card border border-gold/38 hover:border-gold text-champagne hover:text-ivory font-display font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition-[color,background-color,border-color,box-shadow,transform,opacity] cursor-pointer shadow-[0_0_24px_-10px_rgba(209,164,80,0.45)]"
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
          <JoinCard isHost={isHost} onHostLogin={() => setLoginOpen(true)} />
        </div>

        {/* Lineup (students) or host console (organisers) */}
        <section
          id="scheduled-lineup"
          className="rounded-2xl glass-amber-card border border-ivory/10 p-5 sm:p-7 animate-fade-up"
        >
          {isHost ? (
            <HostConsole
              quizzes={quizzes}
              setQuizzes={setQuizzes}
              refreshing={refreshing}
              refreshQuizzes={() => void refreshQuizzes()}
              onSessionExpired={() => {
                setHostEmail(null);
                setLoginOpen(true);
              }}
            />
          ) : (
            <PublicLineup
              quizzes={quizzes}
              refreshing={refreshing}
              refreshQuizzes={() => void refreshQuizzes()}
            />
          )}
        </section>

      </main>

      <footer className="border-t border-ivory/8 bg-void/80 backdrop-blur-sm">
        <div className="page-wrap py-7 flex flex-col md:flex-row md:items-center gap-5 justify-between">
          <div className="flex flex-wrap items-center gap-3.5 sm:gap-4">
            <div className="inline-flex items-center gap-2.5">
              <span className="h-9 w-9 rounded-full bg-card border border-ivory/15 p-1 inline-flex items-center justify-center shrink-0">
                <img
                  src="/brand/ieee-cs-logo.png"
                  alt="IEEE Computer Society"
                  className="w-full h-full object-contain"
                />
              </span>
              <span className="leading-tight">
                <span className="block font-display text-xs font-bold tracking-wider uppercase text-ivory">
                  IEEE Computer Society
                </span>
                <span className="block font-mono text-[10px] text-champagne/60 mt-0.5">
                  Student Chapter · GITAM
                </span>
              </span>
            </div>

            <span className="hidden sm:inline-block h-7 w-px bg-ivory/12" aria-hidden />

            <div className="inline-flex items-center gap-2.5">
              <span className="h-9 w-9 rounded-full bg-edge border border-copper/55 p-1 inline-flex items-center justify-center shrink-0 shadow-[0_0_18px_-6px_rgba(166,107,46,0.75)]">
                <img
                  src="/brand/gitam-cse-crest.png"
                  alt="GITAM School of Computer Science and Engineering"
                  className="w-full h-full object-contain"
                />
              </span>
              <span className="leading-tight">
                <span className="block font-display text-xs font-bold tracking-[0.14em] uppercase text-ivory">
                  GITAM
                </span>
                <span className="block text-[10px] tracking-[0.05em] uppercase text-champagne/60 mt-0.5">
                  School of Computer Science &amp; Engineering
                </span>
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 font-mono text-xs text-champagne/60">
            <span className="text-champagne">REIGNITE · live quiz</span>
            <span>Beyond the classroom. Into the future</span>
          </div>
        </div>
      </footer>

      {loginOpen ? (
        <div
          className="fixed inset-0 z-50 bg-void/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLoginOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl glass-amber-card border border-ivory/12 p-6 sm:p-8 space-y-6 shadow-[0_24px_64px_rgba(0,0,0,0.75)] animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-ivory">
                  Organiser sign in
                </h2>
                <p className="text-sm text-champagne mt-2">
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
