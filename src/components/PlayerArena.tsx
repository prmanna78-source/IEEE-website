"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Crown,
  Dices,
  Flame,
  Loader2,
  LogOut,
  Rocket,
  ThumbsUp,
  TrendingUp,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { PlayerAvatar } from "./PlayerAvatar";
import { AVATARS, getAvatarPreset } from "@/lib/avatars";
import { OPTION_STYLES } from "@/lib/options-theme";
import type { RoomStatePayload, SparkKind } from "@/lib/types";

const SAMPLE_HANDLES = [
  "KernelZero",
  "PixelFox",
  "StackMaster",
  "QuantumBit",
  "CacheWizard",
  "LambdaPrime",
  "Rustacean",
  "ByteRunner",
  "AsyncNinja",
  "NeuralSpark",
];

export function PlayerArena({ pin }: { pin: string }) {
  const [playerId, setPlayerId] = useState<string>("");
  const [nickname, setNickname] = useState<string>("");
  const [avatar, setAvatar] = useState<string>("bot");
  const [joining, setJoining] = useState(false);
  const [checkingSaved, setCheckingSaved] = useState(true);
  const [error, setError] = useState("");
  const [state, setState] = useState<RoomStatePayload | null>(null);
  const [submittingChoice, setSubmittingChoice] = useState<number | null>(null);
  const [localChoice, setLocalChoice] = useState<number | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [sparkCooldown, setSparkCooldown] = useState(false);
  const [lastSparkLabel, setLastSparkLabel] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [leftNotice, setLeftNotice] = useState(false);
  const intentionalLeaveRef = useRef(false);

  // Seamless reconnect from sessionStorage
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
          avatar?: string;
          state?: RoomStatePayload;
          error?: string;
        };
        if (r.ok && d.playerId && d.state) {
          setPlayerId(d.playerId);
          setNickname(d.nickname ?? "");
          if (d.avatar) setAvatar(d.avatar);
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

  // Notify backend immediately on tab close / navigation so projector removes name in real time
  useEffect(() => {
    if (!playerId) return;
    const notifyLeave = () => {
      if (intentionalLeaveRef.current) return;
      const payload = JSON.stringify({ playerId });
      const url = `/api/rooms/${pin}/leave`;
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        navigator.sendBeacon(
          url,
          new Blob([payload], { type: "application/json" })
        );
      } else {
        void fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        });
      }
    };
    window.addEventListener("pagehide", notifyLeave);
    return () => window.removeEventListener("pagehide", notifyLeave);
  }, [pin, playerId]);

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

  function pickRandomHandle() {
    const pick =
      SAMPLE_HANDLES[Math.floor(Math.random() * SAMPLE_HANDLES.length)];
    const num = Math.floor(10 + Math.random() * 89);
    setNickname(`${pick}_${num}`);
    if (error) setError("");
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      setError("Enter a nickname of at least 2 characters.");
      return;
    }
    intentionalLeaveRef.current = false;
    setJoining(true);
    setError("");
    setLeftNotice(false);
    try {
      const res = await fetch(`/api/rooms/${pin}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname: trimmed, avatar }),
      });
      const data = (await res.json()) as {
        playerId?: string;
        nickname?: string;
        avatar?: string;
        state?: RoomStatePayload;
        error?: string;
      };
      if (!res.ok || !data.playerId || !data.state) {
        throw new Error(data.error || "Unable to join room.");
      }
      sessionStorage.setItem(`reignite_player_${pin}`, data.playerId);
      setPlayerId(data.playerId);
      setNickname(data.nickname ?? trimmed);
      if (data.avatar) setAvatar(data.avatar);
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

  async function handleLeaveQuiz() {
    if (!playerId || leaving) return;
    setLeaving(true);
    intentionalLeaveRef.current = true;
    sessionStorage.removeItem(`reignite_player_${pin}`);
    try {
      await fetch(`/api/rooms/${pin}/leave`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId }),
      });
    } catch {
      // still exit locally even if network hiccups
    } finally {
      setPlayerId("");
      setState(null);
      setLocalChoice(null);
      setLeftNotice(true);
      setLeaving(false);
    }
  }

  async function sendSpark(kind: SparkKind, label: string) {
    if (!playerId || sparkCooldown) return;
    setSparkCooldown(true);
    setLastSparkLabel(`${label} pulsed to stage!`);
    setTimeout(() => setSparkCooldown(false), 1400);
    setTimeout(() => setLastSparkLabel(""), 2000);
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
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3 px-6 bg-[#090909]">
        <Loader2 className="w-8 h-8 text-[#F4A928] animate-spin" />
        <p className="text-sm text-[#A5A5A5]">Reconnecting to game session...</p>
      </div>
    );
  }

  // Kicked out state
  if (state?.me?.kicked) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center px-6 text-center gap-5 bg-[#090909] relative overflow-hidden">
        <div className="pointer-events-none fixed inset-0 bg-stage-grid opacity-45" />
        <BrandMark compact />
        <div className="relative z-10 max-w-sm rounded-3xl surface-glass border border-[#E5534B]/50 p-7 space-y-4">
          <XCircle className="w-11 h-11 text-[#F07870] mx-auto" />
          <h1 className="font-display text-xl font-bold text-white">
            Removed from Lobby
          </h1>
          <p className="text-sm text-[#A5A5A5]">
            The host removed this nickname from room {pin}.
          </p>
          <Link
            href="/"
            className="btn-shimmer inline-block px-6 py-3 rounded-2xl bg-[#F4A928] text-[#090909] font-display font-bold text-sm"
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
      <div className="min-h-dvh flex flex-col justify-between bg-[#090909] px-5 py-8 relative overflow-hidden">
        <div className="pointer-events-none fixed inset-0 bg-stage-grid opacity-50" />
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              "radial-gradient(65% 45% at 50% 0%, rgba(244, 169, 40, 0.14), transparent 72%)",
          }}
        />

        <div className="relative z-10 max-w-md w-full mx-auto flex justify-center">
          <BrandMark compact />
        </div>

        <div className="relative z-10 max-w-md w-full mx-auto rounded-3xl surface-gold-card border border-[#473820] p-6 sm:p-8 space-y-5 animate-fade-up">
          <div className="text-center">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#F4A928]/15 border border-[#F4A928]/40 text-[11px] font-bold tracking-[0.22em] uppercase text-[#F4A928]">
              Room PIN · {pin.slice(0, 3)} {pin.slice(3)}
            </span>
            <div className="mt-4 flex flex-col items-center gap-2">
              <PlayerAvatar avatar={avatar} size="xl" className="shadow-[0_0_30px_-8px_rgba(244,169,40,0.6)]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F3D49B]">
                Avatar · {getAvatarPreset(avatar).name}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-2.5">
              Claim Your Challenger Handle
            </h1>
            <p className="text-xs sm:text-sm text-[#A5A5A5] mt-1">
              Your chosen avatar and name appear live on the auditorium projector.
            </p>
            {leftNotice ? (
              <p className="mt-3 text-xs text-[#F3D49B] bg-[#1B150C] border border-[#473820] rounded-xl px-3.5 py-2">
                You left room {pin}. Pick your avatar or tap Join below anytime to rejoin!
              </p>
            ) : null}
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <div className="relative">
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
                className="w-full h-14 pl-4 pr-12 rounded-2xl bg-[#090909] border border-[#3A3224] focus:border-[#F4A928] focus:outline-none text-center font-display text-xl font-bold text-white placeholder:text-[#4B453A] transition-colors"
              />
              <button
                type="button"
                onClick={pickRandomHandle}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-xl bg-[#181612] border border-[#2F2A20] hover:border-[#F4A928] text-[#A5A5A5] hover:text-[#F4A928] transition-colors cursor-pointer"
                title="Generate random tech handle"
              >
                <Dices className="w-4 h-4" />
              </button>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#A5A5A5] mb-2.5 text-center">
                Pick Your Arena Avatar
              </p>
              <div className="grid grid-cols-5 gap-2">
                {AVATARS.map((av) => {
                  const selected = avatar === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatar(av.id)}
                      className={`p-1.5 rounded-2xl flex items-center justify-center transition-all cursor-pointer ${
                        selected
                          ? "bg-[#261D0D] ring-2 ring-[#F4A928] scale-105 shadow-[0_0_24px_-6px_rgba(244,169,40,0.7)]"
                          : "bg-[#0D0C0A] hover:bg-[#191611] opacity-80 hover:opacity-100 hover:scale-105"
                      }`}
                      title={av.name}
                    >
                      <PlayerAvatar avatar={av.id} size="md" />
                    </button>
                  );
                })}
              </div>
            </div>

            {error ? (
              <p className="text-xs sm:text-sm text-[#F07870] text-center font-medium bg-[#2B1212]/70 border border-[#E5534B]/40 rounded-xl py-2 px-3">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={joining}
              className="btn-shimmer w-full h-14 rounded-2xl bg-gradient-to-r from-[#F4A928] via-[#F7B747] to-[#E59D22] hover:brightness-105 disabled:opacity-50 text-[#090909] font-display font-bold text-lg cursor-pointer shadow-[0_14px_34px_-12px_rgba(244,169,40,0.65)]"
            >
              {joining
                ? "Entering Arena..."
                : leftNotice
                ? "Rejoin Live Quiz"
                : "Join Live Quiz"}
            </button>
          </form>
        </div>

        <div className="relative z-10 text-center text-xs text-[#77736C]">
          <Link href="/" className="hover:text-[#F4A928] transition-colors">
            ← Change Game PIN
          </Link>
        </div>
      </div>
    );
  }

  const me = state.me;
  const q = state.currentQuestion;
  const chosen = me?.submittedChoice ?? localChoice;

  return (
    <div className="min-h-dvh flex flex-col bg-[#090909] text-[#F5F1E8] relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 bg-stage-grid opacity-45" />
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(70% 35% at 50% 0%, rgba(244, 169, 40, 0.11), transparent 70%)",
        }}
      />

      {/* Compact Mobile Top Bar */}
      <header className="relative z-20 border-b border-[#242019] bg-[#0B0A09]/85 backdrop-blur-xl px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <PlayerAvatar avatar={me?.avatar ?? avatar} size="sm" />
          <span className="font-display font-bold text-sm sm:text-base text-white truncate">
            {me?.nickname || nickname}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {me && me.streak >= 2 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#F4A928]/15 border border-[#F4A928]/45 text-xs font-bold text-[#F4A928]">
              <Flame className="w-3.5 h-3.5" />
              {me.streak}x
            </span>
          ) : null}
          <span className="px-3.5 py-1.5 rounded-xl bg-[#161410] border border-[#322C20] font-display font-bold text-sm text-[#F4A928] tabular-nums shadow-inner">
            {(me?.score ?? 0).toLocaleString()} pts
          </span>
          <button
            type="button"
            disabled={leaving}
            onClick={() => void handleLeaveQuiz()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#161412] border border-[#2E2B24] hover:border-[#E5534B]/70 text-xs font-semibold text-[#A5A5A5] hover:text-[#F07870] transition-colors cursor-pointer"
            title="Leave quiz room"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{leaving ? "Leaving..." : "Leave"}</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-xl w-full mx-auto px-4 py-6 flex flex-col justify-center">
        {/* PLAYER LOBBY + HYPE SPARKS */}
        {state.status === "lobby" ? (
          <div className="rounded-3xl surface-gold-card border border-[#423520] p-7 text-center space-y-6 animate-fade-up">
            {state.showMascot ? (
              <img
                src="/brand/mascot.png"
                alt="REIGNITE Mascot"
                className="w-28 h-28 object-contain mx-auto animate-float-slow drop-shadow-[0_14px_30px_rgba(244,169,40,0.35)]"
              />
            ) : (
              <div className="flex flex-col items-center gap-2">
                <PlayerAvatar
                  avatar={me?.avatar ?? avatar}
                  size="xl"
                  className="mx-auto animate-float-slow shadow-[0_0_32px_-6px_rgba(244,169,40,0.55)]"
                />
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A5A5A5]">
                  {getAvatarPreset(me?.avatar ?? avatar).name}
                </span>
              </div>
            )}

            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#19150E] border border-[#3B3121] text-[11px] font-bold uppercase tracking-[0.2em] text-[#F4A928]">
                Locked In · Room {state.pin}
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-3">
                See your name on the big screen?
              </h1>
              <p className="text-sm text-[#A5A5A5] mt-2">
                <strong className="text-white">{state.playerCount}</strong>{" "}
                {state.playerCount === 1 ? "challenger" : "challengers"} ready in
                the arena. Pulse a live spark to the projector!
              </p>
            </div>

            <div className="pt-4 border-t border-[#2E271C] space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#77736C]">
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
                    onClick={() => void sendSpark(kind, label)}
                    className="py-3 px-2 rounded-2xl bg-[#0C0B0A] border border-[#2E2B24] hover:border-[#F4A928]/70 active:scale-95 disabled:opacity-50 flex flex-col items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Icon className={`w-5 h-5 ${tint}`} />
                    <span className="text-[11px] font-semibold text-[#F5F1E8]">
                      {label}
                    </span>
                  </button>
                ))}
              </div>
              {lastSparkLabel ? (
                <p className="text-xs font-semibold text-[#F3D49B] animate-pop-in">
                  {lastSparkLabel}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* PLAYER QUESTION PAD */}
        {state.status === "question" && q ? (
          <div className="flex-1 flex flex-col justify-between gap-4 animate-fade-up">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.16em]">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-[#161410] border border-[#322C20] text-[#F4A928]">
                    Q{q.orderIndex + 1} / {q.totalQuestions}
                  </span>
                  {q.doublePoints ? (
                    <span className="px-2.5 py-1 rounded-xl bg-[#F4A928]/18 border border-[#F4A928] text-[#F4A928]">
                      2× PTS
                    </span>
                  ) : null}
                </div>
                <span
                  className={`px-3.5 py-1 rounded-xl border font-display text-base tabular-nums ${
                    secondsLeft <= 5
                      ? "bg-[#2C1111] border-[#E5534B] text-[#F07870] animate-pulse"
                      : "bg-[#161410] border-[#322C20] text-white"
                  }`}
                >
                  {secondsLeft}s
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-[#161512] border border-[#29241C] overflow-hidden p-0.5">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    secondsLeft <= 5
                      ? "bg-gradient-to-r from-[#E5534B] to-[#FF7B73]"
                      : "bg-gradient-to-r from-[#D99A32] to-[#F4A928]"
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

            <div className="rounded-3xl surface-glass border border-[#322C20] p-5">
              <p className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
                {q.prompt}
              </p>
            </div>

            {error ? (
              <p className="text-sm text-[#F07870] text-center bg-[#2B1212] border border-[#E5534B]/40 rounded-xl py-2 px-3">
                {error}
              </p>
            ) : null}

            {chosen !== null ? (
              <div className="flex-1 rounded-3xl surface-gold-card border border-[#F4A928]/50 p-7 flex flex-col items-center justify-center text-center gap-3.5 animate-pop-in">
                <div className="w-14 h-14 rounded-2xl bg-[#F4A928]/15 border border-[#F4A928]/45 flex items-center justify-center">
                  <Loader2 className="w-7 h-7 text-[#F4A928] animate-spin" />
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Answer Locked In!
                </h2>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D0C0A] border border-[#3B3120] text-sm font-semibold text-[#F3D49B]">
                  <span
                    className={`w-6 h-6 rounded-md font-bold text-xs flex items-center justify-center ${
                      OPTION_STYLES[chosen % OPTION_STYLES.length].badgeBg
                    }`}
                  >
                    {OPTION_STYLES[chosen % OPTION_STYLES.length].symbol}
                  </span>
                  <span>{q.options[chosen]}</span>
                </div>
                <p className="text-xs text-[#A5A5A5]">
                  Waiting for timer or host reveal...
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 flex-1 content-start">
                {q.options.map((opt, idx) => {
                  const st = OPTION_STYLES[idx % OPTION_STYLES.length];
                  const isBusy = submittingChoice === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={submittingChoice !== null}
                      onClick={() => void handleSubmitChoice(idx)}
                      className={`w-full min-h-[78px] rounded-2xl border-2 px-4 py-3.5 flex items-center gap-3.5 text-left active:scale-[0.98] disabled:opacity-60 transition-all cursor-pointer ${st.bg} ${st.border} ${st.glow}`}
                    >
                      <span
                        className={`w-11 h-11 rounded-xl shrink-0 font-display font-bold text-base flex items-center justify-center ${st.badgeBg}`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          st.symbol
                        )}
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
            className={`animate-pop-in rounded-3xl border-2 p-7 text-center space-y-5 shadow-2xl ${
              me?.lastCorrect
                ? "bg-gradient-to-b from-[#112A18] to-[#0B180E] border-[#34A853] shadow-[0_0_50px_-14px_rgba(52,168,83,0.45)]"
                : "bg-gradient-to-b from-[#281213] to-[#140B0C] border-[#E5534B]/70"
            }`}
          >
            <div className="flex justify-center">
              {me?.lastCorrect ? (
                <div className="w-16 h-16 rounded-2xl bg-[#34A853]/18 border border-[#34A853]/50 flex items-center justify-center">
                  <CheckCircle2 className="w-10 h-10 text-[#5ECE7B]" />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#E5534B]/18 border border-[#E5534B]/50 flex items-center justify-center">
                  <XCircle className="w-10 h-10 text-[#F07870]" />
                </div>
              )}
            </div>

            <div>
              <h2 className="font-display text-3xl font-bold text-white">
                {me?.lastCorrect
                  ? "Spot On!"
                  : chosen === null
                  ? "Time's Up"
                  : "Not Quite"}
              </h2>
              {me?.lastCorrect ? (
                <div className="space-y-1.5 mt-2">
                  <p className="font-display text-2xl font-bold text-gold-gradient tabular-nums">
                    +{me.lastDelta.toLocaleString()} points
                  </p>
                  {me.lastResponseMs ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#34A853]/15 border border-[#34A853]/35 text-xs text-[#5ECE7B] font-semibold tabular-nums">
                      <Zap className="w-3.5 h-3.5" />
                      Answered in {(me.lastResponseMs / 1000).toFixed(2)}s
                    </span>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-[#F5F1E8] mt-2">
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
              <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#34A853]/20 border border-[#34A853]/45 text-xs font-bold text-[#5ECE7B]">
                <TrendingUp className="w-3.5 h-3.5" />
                Climbed {me.rankDelta} {me.rankDelta === 1 ? "spot" : "spots"}!
              </div>
            ) : null}

            {q.explanation ? (
              <p className="text-xs sm:text-sm text-[#F3D49B] bg-[#090909]/65 rounded-2xl p-4 border border-white/10 leading-relaxed">
                {q.explanation}
              </p>
            ) : null}

            <div className="pt-2 flex items-center justify-center gap-6 rounded-2xl bg-[#090909]/55 py-3.5 px-4 border border-white/10">
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#A5A5A5]">
                  Your Rank
                </span>
                <span className="font-display font-bold text-2xl text-white tabular-nums">
                  #{me?.rank ?? "-"}
                </span>
              </div>
              <div className="h-8 w-px bg-white/15" />
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#A5A5A5]">
                  Total Score
                </span>
                <span className="font-display font-bold text-2xl text-[#F4A928] tabular-nums">
                  {(me?.score ?? 0).toLocaleString()}
                </span>
              </div>
            </div>

            {me?.aheadGap ? (
              <p className="text-xs text-[#F3D49B] bg-[#19150E]/80 border border-[#473820] rounded-xl py-2 px-3">
                Only{" "}
                <strong className="text-[#F4A928]">
                  {me.aheadGap.pointsBehind.toLocaleString()} pts
                </strong>{" "}
                behind <strong>{me.aheadGap.nickname}</strong> (#{me.aheadGap.rank})!
              </p>
            ) : null}
          </div>
        ) : null}

        {/* PLAYER LEADERBOARD / FINISHED */}
        {(state.status === "leaderboard" || state.status === "finished") && (
          <div className="rounded-3xl surface-gold-card border border-[#423520] p-7 text-center space-y-5 animate-fade-up">
            <div className="w-16 h-16 rounded-2xl bg-[#F4A928]/15 border border-[#F4A928]/45 flex items-center justify-center mx-auto shadow-[0_0_28px_-6px_rgba(244,169,40,0.6)]">
              {me?.rank === 1 ? (
                <Crown className="w-8 h-8 text-[#F4A928]" />
              ) : (
                <Trophy className="w-8 h-8 text-[#F4A928]" />
              )}
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#F4A928]">
                {state.status === "finished"
                  ? "Final Standings"
                  : "Current Standing"}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold text-white mt-1.5 tabular-nums">
                Rank #{me?.rank ?? "-"}
              </h1>
              <p className="text-sm text-[#A5A5A5] mt-1.5">
                out of {state.playerCount}{" "}
                {state.playerCount === 1 ? "player" : "players"} ·{" "}
                <strong className="text-[#F4A928] tabular-nums">
                  {(me?.score ?? 0).toLocaleString()} pts
                </strong>
              </p>
              {me?.aheadGap && state.status !== "finished" ? (
                <p className="text-xs text-[#F3D49B] mt-3 bg-[#0E0D0B] border border-[#382E1E] rounded-xl py-2 px-3 inline-block">
                  Just{" "}
                  <strong className="text-[#F4A928]">
                    {me.aheadGap.pointsBehind.toLocaleString()} pts
                  </strong>{" "}
                  behind {me.aheadGap.nickname} (#{me.aheadGap.rank})!
                </p>
              ) : null}
            </div>

            {me && me.bestStreak >= 2 ? (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F4A928]/15 border border-[#F4A928]/45 text-xs font-bold text-[#F4A928]">
                <Flame className="w-4 h-4" />
                Best Streak: {me.bestStreak} in a row
              </div>
            ) : null}

            <div className="text-left space-y-2 pt-4 border-t border-[#2E271C]">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#A5A5A5] mb-2">
                Top 5 Leaderboard
              </p>
              {state.leaderboard.slice(0, 5).map((entry) => {
                const isMe = entry.playerId === playerId;
                return (
                  <div
                    key={entry.playerId}
                    className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-sm ${
                      isMe
                        ? "bg-gradient-to-r from-[#2B200E] to-[#1A140B] border border-[#F4A928]/70 text-white shadow-md"
                        : "bg-[#0D0C0A] border border-[#221F19] text-[#F5F1E8]"
                    }`}
                  >
                    <span className="truncate font-medium inline-flex items-center gap-2 min-w-0">
                      <strong className="text-[#F4A928] tabular-nums shrink-0">
                        #{entry.rank}
                      </strong>
                      <PlayerAvatar avatar={entry.avatar} size="xs" />
                      <span className="truncate">{entry.nickname}</span>
                      {isMe ? (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#F4A928] text-[#090909] shrink-0">
                          You
                        </span>
                      ) : null}
                    </span>
                    <span className="font-display font-bold tabular-nums">
                      {entry.score.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

            {state.status === "finished" ? (
              <Link
                href="/"
                className="btn-shimmer inline-flex items-center justify-center w-full h-13 rounded-2xl bg-gradient-to-r from-[#F4A928] to-[#E59D22] text-[#090909] font-display font-bold text-sm shadow-[0_12px_30px_-10px_rgba(244,169,40,0.6)]"
              >
                Play Another Quiz
              </Link>
            ) : (
              <p className="text-xs text-[#A5A5A5]">
                Eyes on the stage — host is advancing to the next question!
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
