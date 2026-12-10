"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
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
import SlideCommit from "./SlideCommit";
import { StageBackdrop } from "./StageBackdrop";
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
  const [joinSignal, setJoinSignal] = useState(0);
  const [joinSliderError, setJoinSliderError] = useState("Check nickname");
  const pendingJoinRef = useRef<{
    playerId: string;
    nickname: string;
    avatar: string;
    state: RoomStatePayload;
  } | null>(null);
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
      .catch(() => { })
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

  async function commitJoin() {
    const trimmed = nickname.trim();
    if (trimmed.length < 2) {
      const msg = "Enter a nickname of at least 2 characters.";
      setJoinSliderError("Need 2+ chars");
      setError(msg);
      throw new Error(msg);
    }
    intentionalLeaveRef.current = false;
    setError("");
    setLeftNotice(false);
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
      const msg = data.error || "Unable to join room.";
      setJoinSliderError(
        res.status === 409
          ? "Nickname taken"
          : res.status === 403
            ? "Room locked"
            : "Join failed"
      );
      setError(msg);
      throw new Error(msg);
    }
    sessionStorage.setItem(`reignite_player_${pin}`, data.playerId);
    pendingJoinRef.current = {
      playerId: data.playerId,
      nickname: data.nickname ?? trimmed,
      avatar: data.avatar ?? avatar,
      state: data.state,
    };
  }

  function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setJoinSignal((n) => n + 1);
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
    setLastSparkLabel(`${label} sent to the big screen`);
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
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3 px-6 bg-[#0f0e0d]">
        <Loader2 className="w-8 h-8 text-[#F4A928] animate-spin" strokeWidth={1.5} />
        <p className="text-sm text-[#aaa398]">Reconnecting</p>
      </div>
    );
  }

  // Kicked out state
  if (state?.me?.kicked) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center px-6 text-center gap-5 bg-[#0f0e0d] relative isolate overflow-hidden">
        <StageBackdrop compact />
        <BrandMark compact />
        <div className="relative z-10 max-w-sm rounded-2xl glass-amber-card border border-[#E5534B]/50 p-8 space-y-4">
          <XCircle className="w-11 h-11 text-[#F07870] mx-auto" strokeWidth={1.5} />
          <h1 className="font-display text-xl font-medium text-[#efe9de]">
            Removed from the lobby
          </h1>
          <p className="text-sm text-[#aaa398]">
            The host removed this nickname from room {pin}.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-3 rounded-xl btn-amber-pill text-[#12110f] font-display font-medium text-sm"
          >
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  // Step 1: Join Form
  if (!playerId || !state) {
    return (
      <div className="min-h-dvh flex flex-col justify-between bg-[#0f0e0d] px-4 sm:px-5 py-6 sm:py-8 relative isolate overflow-hidden">
        <StageBackdrop compact waves="subtle" />

        <div className="relative z-10 max-w-md w-full mx-auto flex justify-center">
          <BrandMark compact />
        </div>

        <div className="relative z-10 max-w-md w-full mx-auto rounded-2xl glass-amber-card border border-white/10 p-5 sm:p-8 space-y-5 animate-fade-up my-4">
          <div className="text-center">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#161411] border border-white/10 font-mono text-xs text-[#b4ada1]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#5ECE7B] animate-pulse" />
              Room <span className="text-[#F4A928] font-bold">{pin}</span>
            </span>
            <div className="mt-4 flex flex-col items-center gap-2">
              <PlayerAvatar avatar={avatar} size="xl" />
              <span className="px-3 py-0.5 rounded-full bg-white/5 border border-white/10 font-mono text-[11px] font-medium text-[#f3eee4]">
                {getAvatarPreset(avatar).name}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#efe9de] mt-3">
              Pick a nickname
            </h1>
            <p className="text-xs sm:text-sm text-[#aaa398] mt-1">
              Your avatar and name show up on the projector as soon as you join
            </p>
            {leftNotice ? (
              <p className="mt-3 text-xs text-[#efe9de] bg-[#1c1a18] border border-[#efe9de]/8 rounded-xl px-4 py-2">
                You left room {pin}. Pick an avatar and tap Join to get back in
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
                className="w-full h-14 pl-4 pr-12 rounded-xl bg-[#0f0e0d] border border-[#efe9de]/8 focus:border-[#F4A928] focus:outline-none text-center font-display text-xl font-medium text-[#efe9de] placeholder:text-[#8a847a] transition-colors"
              />
              <button
                type="button"
                onClick={pickRandomHandle}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-xl bg-[#1c1a18] border border-[#efe9de]/8 hover:border-[#F4A928] text-[#aaa398] hover:text-[#F4A928] transition-colors cursor-pointer"
                title="Generate random tech handle"
              >
                <Dices className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div>
              <p className="text-[11px] font-medium text-[#aaa398] mb-2.5 text-center">
                Pick an avatar
              </p>
              <div className="grid grid-cols-5 gap-2">
                {AVATARS.map((av) => {
                  const selected = avatar === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatar(av.id)}
                      className={`p-1.5 rounded-2xl flex items-center justify-center transition-all cursor-pointer ${selected
                        ? `bg-[#241f18] border-2 ${av.ring} ${av.glow} scale-105`
                        : "bg-[#141311] border border-white/8 hover:bg-[#1c1a16] opacity-80 hover:opacity-100"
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

            <SlideCommit
              fluid
              submitSignal={joinSignal}
              label={leftNotice ? "Slide to rejoin room" : "Slide to enter room"}
              doneLabel="Joined"
              errorLabel={joinSliderError}
              onConfirm={commitJoin}
              onDone={() => {
                const joined = pendingJoinRef.current;
                if (!joined) return;
                setTimeout(() => {
                  setPlayerId(joined.playerId);
                  setNickname(joined.nickname);
                  setAvatar(joined.avatar);
                  applyState(joined.state);
                  pendingJoinRef.current = null;
                }, 380);
              }}
              trackColor="#141210"
              handleColor="#F4A928"
              successColor="#34A853"
              dangerColor="#e5484d"
              height={56}
              radius={14}
              holdMs={1200}
            />
          </form>
        </div>

        <div className="relative z-10 text-center text-xs text-[#8a847a]">
          <Link href="/" className="inline-flex items-center gap-2 hover:text-[#efe9de] transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            Change game PIN
          </Link>
        </div>
      </div>
    );
  }

  const me = state.me;
  const q = state.currentQuestion;
  const chosen = me?.submittedChoice ?? localChoice;

  return (
    <div className="min-h-dvh flex flex-col bg-[#0f0e0d] text-[#efe9de] relative isolate overflow-hidden">
      <StageBackdrop compact />

      {/* Compact Mobile Game HUD Bar */}
      <header className="relative z-20 border-b border-[#F4A928]/18 bg-[#0c0b0a]/85 backdrop-blur-xl px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <PlayerAvatar avatar={me?.avatar ?? avatar} size="sm" />
          <span className="font-display font-bold text-sm sm:text-base text-[#efe9de] truncate">
            {me?.nickname || nickname}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {me && me.streak >= 2 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#F4A928]/18 border border-[#F4A928]/45 font-mono-tech text-xs font-bold text-[#FFD37A] shadow-[0_0_16px_-4px_rgba(244,169,40,0.65)]">
              <Flame className="w-3.5 h-3.5 text-[#FF981F]" strokeWidth={1.75} />
              {me.streak}x
            </span>
          ) : null}
          <span className="px-3.5 py-1.5 rounded-xl bg-[#16130F] border border-[#F4A928]/35 font-tech font-bold text-sm text-[#FFD37A] tabular-nums shadow-[inset_0_1px_4px_rgba(0,0,0,0.7)]">
            {(me?.score ?? 0).toLocaleString()} <span className="text-[10px] font-mono text-[#aaa398]">PTS</span>
          </span>
          <button
            type="button"
            disabled={leaving}
            onClick={() => void handleLeaveQuiz()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#181512] border border-[#efe9de]/10 hover:border-[#E5534B]/70 text-xs font-medium text-[#aaa398] hover:text-[#F07870] transition-colors cursor-pointer"
            title="Leave quiz room"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">{leaving ? "Leaving" : "Leave"}</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-xl w-full mx-auto px-4 py-6 flex flex-col justify-center">
        {/* PLAYER LOBBY + HYPE SPARKS */}
        {state.status === "lobby" ? (
          <div className="rounded-2xl surface-gold-card border border-white/10 p-7 sm:p-8 text-center space-y-6 animate-fade-up">
            {state.showMascot ? (
              <img
                src="/brand/mascot.png"
                alt="REIGNITE Mascot"
                className="w-28 h-28 object-contain mx-auto"
              />
            ) : (
              <div className="flex flex-col items-center gap-2">
                <PlayerAvatar
                  avatar={me?.avatar ?? avatar}
                  size="xl"
                  className="mx-auto"
                />
                <span className="font-mono text-[11px] text-[#b4ada1]">
                  {getAvatarPreset(me?.avatar ?? avatar).name}
                </span>
              </div>
            )}

            <div>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#161411] border border-white/10 font-mono text-xs text-[#FFD37A]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#5ECE7B] animate-pulse" />
                Room {state.pin}
              </span>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#efe9de] mt-3">
                Look for your name on the big screen
              </h1>
              <p className="text-sm text-[#aaa398] mt-2">
                <strong className="font-tech text-[#FFD37A]">{state.playerCount}</strong>{" "}
                {state.playerCount === 1 ? "challenger" : "challengers"} ready in
                the hall
              </p>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-3">
              <p className="font-mono text-[11px] text-[#837d73]">
                Send a reaction to the screen
              </p>
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    ["bolt", "Spark", Zap, "text-[#FFD37A]", "border-[#F4A928]/35 border-b-[#8A5A0B] hover:border-[#F4A928] bg-[#1C160C]"],
                    ["flame", "Fire", Flame, "text-[#FF8C85]", "border-[#E5534B]/35 border-b-[#7A231E] hover:border-[#E5534B] bg-[#1F1211]"],
                    ["rocket", "Launch", Rocket, "text-[#63E4DD]", "border-[#2EA39D]/35 border-b-[#195E5A] hover:border-[#2EA39D] bg-[#101D1D]"],
                    ["clap", "Cheer", ThumbsUp, "text-[#6CE88D]", "border-[#34A853]/35 border-b-[#1D632F] hover:border-[#34A853] bg-[#111E14]"],
                  ] as const
                ).map(([kind, label, Icon, tint, toneCls]) => (
                  <button
                    key={kind}
                    type="button"
                    disabled={sparkCooldown}
                    onClick={() => void sendSpark(kind, label)}
                    className={`tactile-pad py-3 px-2 rounded-2xl border disabled:opacity-50 flex flex-col items-center gap-1.5 cursor-pointer ${toneCls}`}
                  >
                    <Icon className={`w-5 h-5 ${tint}`} strokeWidth={1.75} />
                    <span className="font-display text-[11px] font-bold text-[#efe9de]">
                      {label}
                    </span>
                  </button>
                ))}
              </div>
              {lastSparkLabel ? (
                <p className="font-mono text-xs font-medium text-[#FFD37A] animate-pop-in">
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
              {/* Segmented Round Tracker */}
              <div className="flex items-center gap-1" aria-label={`Round ${q.orderIndex + 1} of ${q.totalQuestions}`}>
                {Array.from({ length: Math.min(q.totalQuestions, 20) }).map((_, seg) => {
                  const done = seg < q.orderIndex;
                  const active = seg === q.orderIndex;
                  return (
                    <span
                      key={seg}
                      className={`h-1.5 flex-1 rounded-full transition-all ${active
                        ? "bg-[#FFD37A] shadow-[0_0_10px_rgba(244,169,40,0.85)]"
                        : done
                          ? "bg-[#F4A928]/60"
                          : "bg-white/10"
                        }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-xs font-medium">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-[#161411] border border-white/10 font-tech font-bold text-[#F4A928]">
                    Round {q.orderIndex + 1} / {q.totalQuestions}
                  </span>
                  {q.doublePoints ? (
                    <span className="px-2.5 py-1 rounded-xl bg-[#F4A928]/18 border border-[#F4A928] font-mono font-bold uppercase text-[#FFD37A]">
                      2x Points
                    </span>
                  ) : null}
                </div>
                <span
                  className={`score-cell px-4 py-1 rounded-xl border text-base tabular-nums ${secondsLeft <= 5
                    ? "bg-[#2C1111] border-[#E5534B] text-[#FF8C85]"
                    : "border-white/15 text-[#FFD37A]"
                    }`}
                >
                  {secondsLeft}s
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[#16130F] border border-white/10 overflow-hidden p-0.5">
                <div
                  className={`h-full w-full origin-left transition-[transform,background-color] duration-300 rounded-full ${secondsLeft <= 5
                    ? "bg-[#E5534B]"
                    : "bg-gradient-to-r from-[#D98212] via-[#F4A928] to-[#FFD37A]"
                    }`}
                  style={{
                    transform: `scaleX(${Math.min(1, Math.max(0, secondsLeft / q.timeLimitSec))})`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-2xl surface-glass border border-white/10 p-5">
              <p className="font-display text-lg sm:text-xl font-bold text-[#efe9de] leading-snug">
                {q.prompt}
              </p>
            </div>

            {error ? (
              <p className="text-sm text-[#F07870] text-center bg-[#2B1212] border border-[#E5534B]/40 rounded-xl py-2 px-3">
                {error}
              </p>
            ) : null}

            {chosen !== null ? (
              <div className="flex-1 rounded-2xl surface-gold-card border border-white/10 p-8 flex flex-col items-center justify-center text-center gap-4 animate-pop-in">
                <div className="w-16 h-16 rounded-2xl bg-[#F4A928]/16 border border-[#F4A928]/45 flex items-center justify-center animate-pulse-gold">
                  <Loader2 className="w-7 h-7 text-[#FFD37A] animate-spin" strokeWidth={1.75} />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#efe9de]">
                  Answer locked in
                </h2>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#16130F] border border-white/10 text-sm font-medium text-[#efe9de]">
                  <span
                    className={`w-6 h-6 rounded-md font-bold text-xs flex items-center justify-center ${OPTION_STYLES[chosen % OPTION_STYLES.length].badgeBg
                      }`}
                  >
                    {OPTION_STYLES[chosen % OPTION_STYLES.length].symbol}
                  </span>
                  <span>{q.options[chosen]}</span>
                </div>
                <p className="font-mono text-xs text-[#837d73]">
                  Waiting for reveal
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
                      className={`tactile-pad w-full min-h-[78px] rounded-2xl border-2 px-4 py-4 flex items-center gap-4 text-left disabled:opacity-60 cursor-pointer ${st.bg} ${st.border} ${st.glow}`}
                    >
                      <span
                        className={`w-11 h-11 rounded-xl shrink-0 font-display font-bold text-base flex items-center justify-center ${st.badgeBg}`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-5 h-5 animate-spin" strokeWidth={1.75} />
                        ) : (
                          st.symbol
                        )}
                      </span>
                      <span className="font-display font-bold text-base sm:text-lg text-[#efe9de] leading-tight">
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
            className={`animate-pop-in rounded-2xl bg-[#1c1a18] border border-[#efe9de]/8 border-t-4 p-8 text-center space-y-5 ${me?.lastCorrect ? "border-t-[#4cc38a]" : "border-t-[#e5484d]"
              }`}
          >
            <div className="flex justify-center">
              {me?.lastCorrect ? (
                <div className="w-16 h-16 rounded-2xl bg-[#34A853]/18 border border-[#34A853]/50 flex items-center justify-center">
                  <CheckCircle2 className="w-10 h-10 text-[#5ECE7B]" strokeWidth={1.5} />
                </div>
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[#E5534B]/18 border border-[#E5534B]/50 flex items-center justify-center">
                  <XCircle className="w-10 h-10 text-[#F07870]" strokeWidth={1.5} />
                </div>
              )}
            </div>

            <div>
              <h2 className="font-display text-3xl font-bold text-[#efe9de]">
                {me?.lastCorrect
                  ? "Spot on"
                  : chosen === null
                    ? "Time's up"
                    : "Not quite"}
              </h2>
              {me?.lastCorrect ? (
                <div className="space-y-1.5 mt-2">
                  <p className="font-burst font-extrabold text-5xl sm:text-6xl leading-none text-gold-shimmer pt-2 tabular-nums">
                    +{me.lastDelta.toLocaleString("en-US")}
                  </p>
                  <p className="font-mono text-xs text-[#aaa398]">points</p>
                  {me.lastResponseMs ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#34A853]/15 border border-[#34A853]/35 text-xs text-[#5ECE7B] font-medium tabular-nums">
                      <Zap className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Answered in {(me.lastResponseMs / 1000).toFixed(2)}s
                    </span>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-[#efe9de] mt-2">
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
              <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#34A853]/20 border border-[#34A853]/45 text-xs font-medium text-[#5ECE7B]">
                <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                Climbed {me.rankDelta} {me.rankDelta === 1 ? "spot" : "spots"}
              </div>
            ) : null}

            {q.explanation ? (
              <p className="text-xs sm:text-sm text-[#efe9de] bg-[#0f0e0d]/65 rounded-2xl p-4 border border-[#efe9de]/8 leading-relaxed">
                {q.explanation}
              </p>
            ) : null}

            <div className="pt-2 flex items-center justify-center gap-6 rounded-2xl bg-[#0f0e0d]/65 py-4 px-4 border border-[#F4A928]/20">
              <div>
                <span className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#aaa398]">
                  Your rank
                </span>
                <span className="font-tech font-bold text-2xl text-[#efe9de] tabular-nums">
                  #{me?.rank ?? "-"}
                </span>
              </div>
              <div className="h-8 w-px bg-[#F4A928]/20" />
              <div>
                <span className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#aaa398]">
                  Total score
                </span>
                <span className="font-tech font-bold text-2xl text-[#F4A928] tabular-nums">
                  {(me?.score ?? 0).toLocaleString()}
                </span>
              </div>
            </div>

            {me?.aheadGap ? (
              <p className="text-xs text-[#efe9de] bg-[#1c1a18]/80 border border-[#efe9de]/8 rounded-xl py-2 px-3">
                Only{" "}
                <strong className="text-[#F4A928]">
                  {me.aheadGap.pointsBehind.toLocaleString()} pts
                </strong>{" "}
                behind <strong>{me.aheadGap.nickname}</strong> (#{me.aheadGap.rank})
              </p>
            ) : null}
          </div>
        ) : null}

        {/* PLAYER LEADERBOARD / FINISHED */}
        {(state.status === "leaderboard" || state.status === "finished") && (
          <div className="rounded-2xl surface-gold-card border border-white/10 p-8 text-center space-y-5 animate-fade-up">
            <div className="w-16 h-16 rounded-2xl bg-[#F4A928]/15 border border-[#F4A928]/40 flex items-center justify-center mx-auto">
              {me?.rank === 1 ? (
                <Crown className="w-8 h-8 text-[#F4A928]" strokeWidth={1.5} />
              ) : (
                <Trophy className="w-8 h-8 text-[#F4A928]" strokeWidth={1.5} />
              )}
            </div>

            <div>
              <p className="font-mono text-xs text-[#F4A928]">
                {state.status === "finished"
                  ? "Final standings"
                  : "Current standing"}
              </p>
              <h1 className="font-burst font-extrabold text-6xl sm:text-7xl leading-none text-gold-shimmer mt-2 tabular-nums">
                #{me?.rank ?? "-"}
              </h1>
              <p className="text-sm text-[#aaa398] mt-1.5">
                out of {state.playerCount}{" "}
                {state.playerCount === 1 ? "player" : "players"} ·{" "}
                <strong className="text-[#F4A928] tabular-nums">
                  {(me?.score ?? 0).toLocaleString()} pts
                </strong>
              </p>
              {me?.aheadGap && state.status !== "finished" ? (
                <p className="text-xs text-[#efe9de] mt-3 bg-[#161513] border border-[#efe9de]/8 rounded-xl py-2 px-3 inline-block">
                  Just{" "}
                  <strong className="text-[#F4A928]">
                    {me.aheadGap.pointsBehind.toLocaleString()} pts
                  </strong>{" "}
                  behind {me.aheadGap.nickname} (#{me.aheadGap.rank})
                </p>
              ) : null}
            </div>

            {me && me.bestStreak >= 2 ? (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-[#F4A928]/15 border border-[#efe9de]/10 text-xs font-medium text-[#F4A928]">
                <Flame className="w-4 h-4" strokeWidth={1.5} />
                Best streak: {me.bestStreak} in a row
              </div>
            ) : null}

            <div className="text-left space-y-2 pt-4 border-t border-[#efe9de]/8">
              <p className="text-[11px] font-medium text-[#aaa398] mb-2">
                Top 5
              </p>
              {state.leaderboard.slice(0, 5).map((entry) => {
                const isMe = entry.playerId === playerId;
                return (
                  <div
                    key={entry.playerId}
                    className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-sm ${isMe
                      ? "bg-[#262421] border border-[#F4A928]/70 text-[#efe9de]"
                      : "bg-[#161513] border border-[#efe9de]/8 text-[#efe9de]"
                      }`}
                  >
                    <span className="truncate font-medium inline-flex items-center gap-2 min-w-0">
                      <strong className="text-[#F4A928] tabular-nums shrink-0">
                        #{entry.rank}
                      </strong>
                      <PlayerAvatar avatar={entry.avatar} size="xs" />
                      <span className="truncate">{entry.nickname}</span>
                      {isMe ? (
                        <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-[#F4A928] text-[#12110f] shrink-0">
                          You
                        </span>
                      ) : null}
                    </span>
                    <span className="font-display font-medium tabular-nums">
                      {entry.score.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

            {state.status === "finished" ? (
              <Link
                href="/"
                className="inline-flex items-center justify-center w-full h-12 rounded-xl bg-[#F4A928] text-[#12110f] font-display font-medium text-sm"
              >
                Play another quiz
              </Link>
            ) : (
              <p className="text-xs text-[#aaa398]">
                Eyes on the big screen. Next question coming up
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
