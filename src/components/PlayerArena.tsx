"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Flame,
  Loader2,
  Rocket,
  Sparkles,
  ThumbsUp,
  TrendingUp,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { OPTION_STYLES } from "@/lib/options-theme";
import type { RoomStatePayload, SparkKind } from "@/lib/types";

export function PlayerArena({ pin }: { pin: string }) {
  const [playerId, setPlayerId] = useState<string>("");
  const [nickname, setNickname] = useState<string>("");
  const [joining, setJoining] = useState(false);
  const [checkingSaved, setCheckingSaved] = useState(true);
  const [error, setError] = useState("");
  const [state, setState] = useState<RoomStatePayload | null>(null);
  const [submittingChoice, setSubmittingChoice] = useState<number | null>(null);
  const [localChoice, setLocalChoice] = useState<number | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [sparkCooldown, setSparkCooldown] = useState(false);

  // Attempt seamless reconnect from sessionStorage
  useEffect(() => {
    const savedId = sessionStorage.getItem(`reignite_player_${pin}`);
    if (!savedId) {
      setCheckingSaved(false);
      return;
    }

    void fetch(`/api/rooms/${pin}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ existingPlayerId: savedId }),
    })
      .then(async (r) => {
        const d = (await r.json()) as {
          playerId?: string;
          nickname?: string;
          state?: RoomStatePayload;
          error?: string;
        };
        if (r.ok && d.playerId && d.state) {
          setPlayerId(d.playerId);
          setNickname(d.nickname ?? "");
          setState(d.state);
          setClockOffsetMs(d.state.serverNowMs - Date.now());
        } else {
          sessionStorage.removeItem(`reignite_player_${pin}`);
        }
      })
      .catch(() => {})
      .finally(() => setCheckingSaved(false));
  }, [pin]);

  const applyState = useCallback((next: RoomStatePayload) => {
    setClockOffsetMs(next.serverNowMs - Date.now());
    setState(next);
    if (
      next.me?.submittedChoice !== undefined &&
      next.me?.submittedChoice !== null
    ) {
      setLocalChoice(next.me.submittedChoice);
    } else if (next.status === "question") {
      setLocalChoice(null);
    }
  }, []);

  // Subscribe to SSE stream once player has joined
  useEffect(() => {
    if (!playerId) return;
    let closed = false;
    const es = new EventSource(
      `/api/rooms/${pin}/stream?playerId=${encodeURIComponent(playerId)}`
    );

    es.addEventListener("state", (evt) => {
      if (closed) return;
      try {
        const next = JSON.parse((evt as MessageEvent).data) as RoomStatePayload;
        applyState(next);
        setError("");
      } catch {
        // ignore parse glitch
      }
    });

    es.addEventListener("not_found", () => {
      if (!closed) setError("This quiz room no longer exists.");
    });

    return () => {
      closed = true;
      es.close();
    };
  }, [pin, playerId, applyState]);

  // Countdown timer on player device
  useEffect(() => {
    if (!state || state.status !== "question" || !state.questionEndsAtMs) return;
    const endsAt = state.questionEndsAtMs;
    const update = () => {
      const rem = Math.max(0, endsAt - (Date.now() + clockOffsetMs));
      setSecondsLeft(Math.ceil(rem / 1000));
    };
    update();
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [state, clockOffsetMs]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      setError("Enter a nickname of at least 2 characters.");
      return;
    }
    setJoining(true);
    setError("");
    try {
      const res = await fetch(`/api/rooms/${pin}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname: trimmed }),
      });
      const data = (await res.json()) as {
        playerId?: string;
        nickname?: string;
        state?: RoomStatePayload;
        error?: string;
      };
      if (!res.ok || !data.playerId || !data.state) {
        throw new Error(data.error || "Unable to join room.");
      }
      sessionStorage.setItem(`reignite_player_${pin}`, data.playerId);
      setPlayerId(data.playerId);
      setNickname(data.nickname ?? trimmed);
      applyState(data.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join.");
    } finally {
      setJoining(false);
    }
  }

  async function handleSubmitChoice(choiceIdx: number) {
    if (!state || !playerId || state.status !== "question") return;
    if (localChoice !== null || submittingChoice !== null) return;

    setSubmittingChoice(choiceIdx);
    setError("");
    try {
      const res = await fetch(`/api/rooms/${pin}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerId,
          qIdx: state.currentQIdx,
          choiceIdx,
        }),
      });
      const data = (await res.json()) as {
        submittedChoice?: number;
        state?: RoomStatePayload;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Could not record answer.");
      }
      setLocalChoice(choiceIdx);
      if (data.state) applyState(data.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmittingChoice(null);
    }
  }

  async function sendSpark(kind: SparkKind) {
    if (!playerId || sparkCooldown) return;
    setSparkCooldown(true);
    setTimeout(() => setSparkCooldown(false), 1400);
    try {
      await fetch(`/api/rooms/${pin}/spark`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, kind }),
      });
    } catch {
      // ignore non-critical spark failure
    }
  }

  if (checkingSaved) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3 px-6">
        <Loader2 className="w-7 h-7 text-[#F4A928] animate-spin" />
        <p className="text-sm text-[#A5A5A5]">Checking game session...</p>
      </div>
    );
  }

  // Kicked out state
  if (state?.me?.kicked) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center px-6 text-center gap-5">
        <BrandMark compact />
        <div className="max-w-sm rounded-2xl bg-[#141414] border border-[#E5534B]/50 p-7 space-y-3">
          <XCircle className="w-10 h-10 text-[#F07870] mx-auto" />
          <h1 className="font-display text-xl font-bold text-white">
            Removed from Lobby
          </h1>
          <p className="text-sm text-[#A5A5A5]">
            The host removed this nickname from room {pin}.
          </p>
          <Link
            href="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#F4A928] text-[#090909] font-display font-bold text-sm"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  // Step 1: Join Form
  if (!playerId || !state) {
    return (
      <div className="min-h-dvh flex flex-col justify-between bg-[#090909] px-5 py-8">
        <div className="max-w-md w-full mx-auto flex justify-center">
          <BrandMark compact />
        </div>

        <div className="max-w-md w-full mx-auto rounded-2xl bg-[#141414] border border-[#2E2B24] p-6 sm:p-8 shadow-2xl space-y-5">
          <div className="text-center">
            <span className="inline-block px-3 py-1 rounded-full bg-[#F4A928]/15 border border-[#F4A928]/35 text-[11px] font-bold tracking-[0.2em] uppercase text-[#F4A928]">
              Room PIN · {pin}
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-3">
              Pick Your Nickname
            </h1>
            <p className="text-xs sm:text-sm text-[#A5A5A5] mt-1">
              Your name appears live on the auditorium leaderboard.
            </p>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <input
              type="text"
              maxLength={22}
              autoFocus
              placeholder="e.g. Ada_CSE or Roll_404"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                if (error) setError("");
              }}
              className="w-full h-14 px-4 rounded-xl bg-[#090909] border border-[#353027] focus:border-[#F4A928] focus:outline-none text-center font-display text-xl font-bold text-white placeholder:text-[#4B453A]"
            />

            {error ? (
              <p className="text-sm text-[#F07870] text-center font-medium">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={joining}
              className="w-full h-14 rounded-xl bg-[#F4A928] hover:bg-[#f7b747] disabled:opacity-50 text-[#090909] font-display font-bold text-lg cursor-pointer"
            >
              {joining ? "Joining..." : "Join Live Quiz"}
            </button>
          </form>
        </div>

        <div className="text-center text-xs text-[#77736C]">
          <Link href="/" className="hover:text-[#F4A928] transition-colors">
            Change Game PIN
          </Link>
        </div>
      </div>
    );
  }

  const me = state.me;
  const q = state.currentQuestion;
  const chosen = me?.submittedChoice ?? localChoice;

  return (
    <div className="min-h-dvh flex flex-col bg-[#090909] text-[#F5F1E8]">
      {/* Compact Mobile Top Bar */}
      <header className="border-b border-[#242019] bg-[#0D0D0D] px-4 h-15 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/brand/ieee-cs-logo.png"
            alt="IEEE CS GITAM"
            className="h-6 w-auto shrink-0"
          />
          <span className="font-display font-bold text-sm text-white truncate">
            {me?.nickname || nickname}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {me && me.streak >= 2 ? (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F4A928]/15 border border-[#F4A928]/40 text-xs font-bold text-[#F4A928]">
              <Flame className="w-3.5 h-3.5" />
              {me.streak}x
            </span>
          ) : null}
          <span className="px-3 py-1 rounded-lg bg-[#161616] border border-[#2E2B24] font-display font-bold text-sm text-[#F4A928] tabular-nums">
            {(me?.score ?? 0).toLocaleString()} pts
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-6 flex flex-col justify-center">
        {/* PLAYER LOBBY + HYPE SPARKS */}
        {state.status === "lobby" ? (
          <div className="rounded-2xl bg-[#141414] border border-[#2E2B24] p-7 text-center space-y-6">
            {state.showMascot ? (
              <img
                src="/brand/mascot.png"
                alt="REIGNITE Mascot"
                className="w-28 h-28 object-contain mx-auto animate-float-slow"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#F4A928]/15 border border-[#F4A928]/40 flex items-center justify-center mx-auto animate-pulse-gold">
                <Sparkles className="w-8 h-8 text-[#F4A928]" />
              </div>
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F4A928]">
                You&apos;re In · Room {state.pin}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-2">
                See your name on the big screen?
              </h1>
              <p className="text-sm text-[#A5A5A5] mt-2">
                {state.playerCount}{" "}
                {state.playerCount === 1 ? "player" : "players"} currently in
                the lobby. Send a live spark to the auditorium screen!
              </p>
            </div>

            <div className="pt-3 border-t border-[#242019]">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#77736C] mb-3">
                Tap to Pulse Live Spark
              </p>
              <div className="grid grid-cols-4 gap-2.5">
                {(
                  [
                    ["bolt", "Spark", Zap, "text-[#F4A928]"],
                    ["flame", "Fire", Flame, "text-[#F07870]"],
                    ["rocket", "Launch", Rocket, "text-[#58C9C3]"],
                    ["clap", "Cheer", ThumbsUp, "text-[#5ECE7B]"],
                  ] as const
                ).map(([kind, label, Icon, tint]) => (
                  <button
                    key={kind}
                    type="button"
                    disabled={sparkCooldown}
                    onClick={() => void sendSpark(kind)}
                    className="py-2.5 px-2 rounded-xl bg-[#0D0D0D] border border-[#2E2B24] hover:border-[#F4A928]/60 active:scale-95 disabled:opacity-50 flex flex-col items-center gap-1 transition-all cursor-pointer"
                  >
                    <Icon className={`w-5 h-5 ${tint}`} />
                    <span className="text-[11px] font-medium text-[#F5F1E8]">
                      {label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* PLAYER QUESTION PAD */}
        {state.status === "question" && q ? (
          <div className="flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.16em]">
                <span className="text-[#F4A928]">
                  Q{q.orderIndex + 1} / {q.totalQuestions}
                  {q.doublePoints ? " · 2× POINTS" : ""}
                </span>
                <span
                  className={`px-3 py-1 rounded-lg border font-display text-base ${
                    secondsLeft <= 5
                      ? "bg-[#2C1111] border-[#E5534B] text-[#F07870]"
                      : "bg-[#161616] border-[#2E2B24] text-white"
                  }`}
                >
                  {secondsLeft}s
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-[#181818] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    secondsLeft <= 5 ? "bg-[#E5534B]" : "bg-[#F4A928]"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, Math.round((secondsLeft / q.timeLimitSec) * 100))
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-[#141414] border border-[#2E2B24] p-5">
              <p className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                {q.prompt}
              </p>
            </div>

            {error ? (
              <p className="text-sm text-[#F07870] text-center">{error}</p>
            ) : null}

            {chosen !== null ? (
              <div className="flex-1 rounded-2xl bg-[#16140E] border border-[#F4A928]/50 p-7 flex flex-col items-center justify-center text-center gap-3">
                <Loader2 className="w-8 h-8 text-[#F4A928] animate-spin" />
                <h2 className="font-display text-2xl font-bold text-white">
                  Answer Locked In!
                </h2>
                <p className="text-sm text-[#F3D49B]">
                  Locked choice:{" "}
                  {OPTION_STYLES[chosen % OPTION_STYLES.length].symbol}{" "}
                  {q.options[chosen]}
                </p>
                <p className="text-xs text-[#A5A5A5]">
                  Waiting for timer or host reveal...
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 flex-1 content-start">
                {q.options.map((opt, idx) => {
                  const st = OPTION_STYLES[idx % OPTION_STYLES.length];
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={submittingChoice !== null}
                      onClick={() => void handleSubmitChoice(idx)}
                      className={`w-full min-h-[76px] rounded-2xl border-2 px-4 py-3.5 flex items-center gap-3.5 text-left active:scale-[0.98] transition-all cursor-pointer ${st.bg} ${st.border}`}
                    >
                      <span
                        className={`w-10 h-10 rounded-xl shrink-0 font-display font-bold text-base flex items-center justify-center ${st.badgeBg}`}
                      >
                        {st.symbol}
                      </span>
                      <span className="font-display font-bold text-base sm:text-lg text-white leading-tight">
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {/* PLAYER REVEAL FEEDBACK */}
        {state.status === "reveal" && q ? (
          <div
            className={`rounded-2xl border-2 p-7 text-center space-y-4 ${
              me?.lastCorrect
                ? "bg-[#0F2415] border-[#34A853]"
                : "bg-[#221112] border-[#E5534B]/70"
            }`}
          >
            {me?.lastCorrect ? (
              <CheckCircle2 className="w-14 h-14 text-[#5ECE7B] mx-auto" />
            ) : (
              <XCircle className="w-14 h-14 text-[#F07870] mx-auto" />
            )}

            <div>
              <h2 className="font-display text-3xl font-bold text-white">
                {me?.lastCorrect
                  ? "Correct!"
                  : chosen === null
                  ? "Time's Up"
                  : "Not Quite"}
              </h2>
              {me?.lastCorrect ? (
                <div className="space-y-1 mt-1">
                  <p className="font-display text-xl font-bold text-[#F4A928]">
                    +{me.lastDelta.toLocaleString()} points
                  </p>
                  {me.lastResponseMs ? (
                    <p className="text-xs text-[#5ECE7B] font-medium">
                      Answered in {(me.lastResponseMs / 1000).toFixed(2)}s
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-[#F5F1E8] mt-1">
                  Correct answer:{" "}
                  <strong className="text-[#5ECE7B]">
                    {q.correctIndex !== undefined
                      ? q.options[q.correctIndex]
                      : ""}
                  </strong>
                </p>
              )}
            </div>

            {me && me.rankDelta > 0 ? (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#34A853]/15 border border-[#34A853]/40 text-xs font-bold text-[#5ECE7B]">
                <TrendingUp className="w-3.5 h-3.5" />
                Climbed {me.rankDelta} {me.rankDelta === 1 ? "spot" : "spots"}!
              </div>
            ) : null}

            {q.explanation ? (
              <p className="text-xs sm:text-sm text-[#F3D49B] bg-[#090909]/60 rounded-xl p-3.5 border border-white/10">
                {q.explanation}
              </p>
            ) : null}

            <div className="pt-2 flex items-center justify-center gap-6 text-sm">
              <div>
                <span className="block text-[11px] uppercase tracking-wider text-[#A5A5A5]">
                  Your Rank
                </span>
                <span className="font-display font-bold text-xl text-white">
                  #{me?.rank ?? "-"}
                </span>
              </div>
              <div className="h-8 w-px bg-white/15" />
              <div>
                <span className="block text-[11px] uppercase tracking-wider text-[#A5A5A5]">
                  Total Score
                </span>
                <span className="font-display font-bold text-xl text-[#F4A928]">
                  {(me?.score ?? 0).toLocaleString()}
                </span>
              </div>
            </div>

            {me?.aheadGap ? (
              <p className="text-xs text-[#F3D49B]">
                Only{" "}
                <strong className="text-[#F4A928]">
                  {me.aheadGap.pointsBehind.toLocaleString()} pts
                </strong>{" "}
                behind {me.aheadGap.nickname} (#{me.aheadGap.rank})!
              </p>
            ) : null}
          </div>
        ) : null}

        {/* PLAYER LEADERBOARD / FINISHED */}
        {(state.status === "leaderboard" || state.status === "finished") && (
          <div className="rounded-2xl bg-[#141414] border border-[#2E2B24] p-7 text-center space-y-5">
            <Trophy className="w-12 h-12 text-[#F4A928] mx-auto" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F4A928]">
                {state.status === "finished"
                  ? "Final Standings"
                  : "Current Standing"}
              </p>
              <h1 className="font-display text-4xl font-bold text-white mt-1">
                Rank #{me?.rank ?? "-"}
              </h1>
              <p className="text-sm text-[#A5A5A5] mt-1">
                out of {state.playerCount}{" "}
                {state.playerCount === 1 ? "player" : "players"} ·{" "}
                <strong className="text-[#F4A928]">
                  {(me?.score ?? 0).toLocaleString()} pts
                </strong>
              </p>
              {me?.aheadGap && state.status !== "finished" ? (
                <p className="text-xs text-[#F3D49B] mt-2">
                  Just{" "}
                  <strong className="text-[#F4A928]">
                    {me.aheadGap.pointsBehind.toLocaleString()} pts
                  </strong>{" "}
                  behind {me.aheadGap.nickname} (#{me.aheadGap.rank})!
                </p>
              ) : null}
            </div>

            {me && me.bestStreak >= 2 ? (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F4A928]/15 border border-[#F4A928]/40 text-xs font-bold text-[#F4A928]">
                <Flame className="w-4 h-4" />
                Best Streak: {me.bestStreak} in a row
              </div>
            ) : null}

            <div className="text-left space-y-2 pt-3 border-t border-[#26221B]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A5A5A5]">
                Top 5 Leaderboard
              </p>
              {state.leaderboard.slice(0, 5).map((entry) => (
                <div
                  key={entry.playerId}
                  className={`flex items-center justify-between px-3.5 py-2 rounded-lg text-sm ${
                    entry.playerId === playerId
                      ? "bg-[#F4A928]/15 border border-[#F4A928]/50 text-white"
                      : "bg-[#0E0E0E] text-[#F5F1E8]"
                  }`}
                >
                  <span className="truncate">
                    <strong className="text-[#F4A928] mr-2">
                      #{entry.rank}
                    </strong>
                    {entry.nickname}
                  </span>
                  <span className="font-display font-bold tabular-nums">
                    {entry.score.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            {state.status === "finished" ? (
              <Link
                href="/"
                className="inline-flex items-center justify-center w-full h-12 rounded-xl bg-[#F4A928] text-[#090909] font-display font-bold text-sm"
              >
                Play Another Quiz
              </Link>
            ) : (
              <p className="text-xs text-[#A5A5A5]">
                Get ready — host is advancing to the next question!
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
