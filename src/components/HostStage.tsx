"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  Flame,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  Rocket,
  RefreshCw,
  ThumbsUp,
  TrendingDown,
  TrendingUp,
  Trophy,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { PlayerAvatar } from "./PlayerAvatar";
import { StageBackdrop } from "./StageBackdrop";
import { OPTION_STYLES } from "@/lib/options-theme";
import {
  playJoinChime,
  playPodiumFanfare,
  playQuestionStart,
  playRevealChime,
  playTick,
} from "@/lib/audio";
import type { RoomStatePayload, SparkKind } from "@/lib/types";

function SparkIcon({ kind }: { kind: SparkKind }) {
  const cls = "w-3.5 h-3.5 text-[#aaa398]";
  if (kind === "bolt") return <Zap className={cls} strokeWidth={1.5} />;
  if (kind === "flame") return <Flame className={cls} strokeWidth={1.5} />;
  if (kind === "rocket") return <Rocket className={cls} strokeWidth={1.5} />;
  return <ThumbsUp className={cls} strokeWidth={1.5} />;
}

export function HostStage({
  pin,
  isAuthenticatedHost = false,
}: {
  pin: string;
  isAuthenticatedHost?: boolean;
}) {
  const [hostSecret, setHostSecret] = useState<string>("");
  const [secretChecked, setSecretChecked] = useState(false);
  const [state, setState] = useState<RoomStatePayload | null>(null);
  const [error, setError] = useState<string>("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [joinUrl, setJoinUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const prevCountRef = useRef<number>(0);
  const prevStatusRef = useRef<string>("");
  const lastBeepSecRef = useRef<number>(-1);
  const autoRevealedQRef = useRef<number>(-1);

  useEffect(() => {
    const saved = sessionStorage.getItem(`reignite_host_${pin}`) ?? "";
    setHostSecret(saved);
    setSecretChecked(true);
    const targetUrl = `${window.location.origin}/play/${pin}`;
    setJoinUrl(targetUrl);
    void QRCode.toDataURL(targetUrl, {
      width: 380,
      margin: 2,
      color: { dark: "#090909", light: "#F5F1E8" },
    }).then(setQrDataUrl);
  }, [pin]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if browser blocks fullscreen
    }
  }

  const applyNewState = useCallback(
    (next: RoomStatePayload) => {
      setClockOffsetMs(next.serverNowMs - Date.now());
      setState(next);

      if (
        next.status === "lobby" &&
        next.playerCount > prevCountRef.current &&
        prevCountRef.current > 0
      ) {
        playJoinChime(soundOn);
      }
      prevCountRef.current = next.playerCount;

      if (next.status !== prevStatusRef.current) {
        if (next.status === "question") playQuestionStart(soundOn);
        if (next.status === "reveal") playRevealChime(soundOn);
        if (next.status === "finished") {
          playPodiumFanfare(soundOn);
          void confetti({
            particleCount: 130,
            spread: 85,
            origin: { y: 0.58 },
            colors: ["#F4A928", "#F3D49B", "#FFFFFF", "#D99A32"],
          });
        }
        prevStatusRef.current = next.status;
      }
    },
    [soundOn]
  );

  const canControl = Boolean(hostSecret || isAuthenticatedHost);

  // Real-time SSE connection with automatic fallback snapshot fetch
  useEffect(() => {
    if (!secretChecked || !canControl) return;
    let es: EventSource | null = null;
    let closed = false;

    const url = hostSecret
      ? `/api/rooms/${pin}/stream?hostSecret=${encodeURIComponent(hostSecret)}`
      : `/api/rooms/${pin}/stream`;
    es = new EventSource(url);
    es.addEventListener("state", (evt) => {
      if (closed) return;
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as RoomStatePayload;
        applyNewState(parsed);
        setError("");
      } catch {
        // ignore parse glitch
      }
    });
    es.addEventListener("not_found", () => {
      if (!closed) setError("Game room not found or expired.");
    });

    const headers: Record<string, string> = {};
    if (hostSecret) headers["x-host-secret"] = hostSecret;
    void fetch(`/api/rooms/${pin}/state`, {
      headers,
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d: { state?: RoomStatePayload; error?: string }) => {
        if (d.state) applyNewState(d.state);
        else if (d.error) setError(d.error);
      })
      .catch(() => {});

    return () => {
      closed = true;
      es?.close();
    };
  }, [pin, hostSecret, secretChecked, canControl, applyNewState]);

  const sendControl = useCallback(
    async (
      action:
        | "start"
        | "reveal"
        | "leaderboard"
        | "next"
        | "finish"
        | "toggleLock"
        | "toggleMascot"
        | "kickPlayer",
      playerId?: string
    ) => {
      if (!canControl) return;
      setBusy(true);
      try {
        const res = await fetch(`/api/rooms/${pin}/control`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            hostSecret: hostSecret || undefined,
            action,
            playerId,
          }),
        });
        const data = (await res.json()) as {
          state?: RoomStatePayload;
          error?: string;
        };
        if (!res.ok) {
          setError(data.error || "Host command failed.");
        } else if (data.state) {
          applyNewState(data.state);
        }
      } catch {
        setError("Network error communicating with quiz room.");
      } finally {
        setBusy(false);
      }
    },
    [pin, hostSecret, canControl, applyNewState]
  );

  // Live countdown ticker + auto-reveal when timer hits 0 or all players answered
  useEffect(() => {
    if (!state || state.status !== "question" || !state.questionEndsAtMs) {
      lastBeepSecRef.current = -1;
      return;
    }

    const qIdx = state.currentQIdx;
    const endsAt = state.questionEndsAtMs;

    const tick = () => {
      const serverNow = Date.now() + clockOffsetMs;
      const remMs = Math.max(0, endsAt - serverNow);
      const sec = Math.ceil(remMs / 1000);
      setSecondsLeft(sec);

      if (sec <= 5 && sec >= 1 && sec !== lastBeepSecRef.current) {
        lastBeepSecRef.current = sec;
        playTick(soundOn, sec <= 3);
      }

      if (remMs <= 0 && autoRevealedQRef.current !== qIdx) {
        autoRevealedQRef.current = qIdx;
        void sendControl("reveal");
      }
    };

    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [state, clockOffsetMs, soundOn, sendControl]);

  // Auto-reveal smoothly if all joined players have answered
  useEffect(() => {
    if (
      state &&
      state.status === "question" &&
      state.playerCount > 0 &&
      state.answeredCount >= state.playerCount &&
      autoRevealedQRef.current !== state.currentQIdx
    ) {
      autoRevealedQRef.current = state.currentQIdx;
      const t = setTimeout(() => {
        void sendControl("reveal");
      }, 650);
      return () => clearTimeout(t);
    }
  }, [state, sendControl]);

  function handleCopyLink() {
    if (!joinUrl) return;
    void navigator.clipboard.writeText(joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function exportResultsCsv() {
    if (!state) return;
    const rows = [
      ["Rank", "Nickname", "Score", "Current Streak", "Best Streak"],
      ...state.leaderboard.map((e) => [
        String(e.rank),
        `"${e.nickname.replace(/"/g, '""')}"`,
        String(e.score),
        String(e.streak),
        String(e.bestStreak),
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reignite-quiz-${pin}-results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxVote = useMemo(() => {
    if (!state?.optionCounts) return 1;
    return Math.max(1, ...state.optionCounts);
  }, [state?.optionCounts]);

  if (secretChecked && !canControl) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center gap-6 relative isolate bg-[#0f0e0d] overflow-hidden">
        <StageBackdrop compact flux="subtle" />
        <BrandMark />
        <div className="relative z-10 max-w-md rounded-2xl glass-amber-card hud-corners border border-[#F4A928]/35 p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#efe9de]">
            Organiser sign-in needed
          </h1>
          <p className="text-sm text-[#b8b0a3] leading-relaxed">
            Sign in with an authorised IEEE CS GITAM email on the home page to run room{" "}
            <span className="text-[#F4A928] font-medium">{pin}</span>. Players join from their phones.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/play/${pin}`}
              className="btn-shimmer inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl btn-amber-pill text-[#12110f] font-display font-bold text-sm"
            >
              Join as player
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1c1a18] border border-[#efe9de]/10 text-[#efe9de] font-display font-medium text-sm"
            >
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5 relative isolate bg-[#0f0e0d] overflow-hidden">
        <StageBackdrop compact />
        <BrandMark />
        <div className="relative z-10 flex items-center gap-3 px-5 py-3 rounded-lg glass-amber-card border border-[#efe9de]/10 text-sm text-[#efe9de]">
          <RefreshCw className="w-4 h-4 text-[#aaa398] animate-spin" strokeWidth={1.5} />
          <span>{error || "Connecting to the stage"}</span>
        </div>
      </div>
    );
  }

  const q = state.currentQuestion;
  const podium = state.leaderboard.slice(0, 3);
  const formattedPin = `${state.pin.slice(0, 3)} ${state.pin.slice(3)}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0b0a] text-[#efe9de] relative isolate overflow-hidden">
      <StageBackdrop flux="stage" />

      {/* Auditorium Broadcast Control Bar */}
      <header className="relative z-20 border-b border-[#efe9de]/10 bg-[#0f0e0d]/80 px-4 sm:px-8 h-18 flex items-center justify-between gap-4">
        <BrandMark compact />

        <div className="flex items-center gap-2 sm:gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="hidden md:flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#1c1a18] border border-[#efe9de]/8 hover:border-[#F4A928] transition-colors cursor-pointer"
            title="Copy player join link"
          >
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#aaa398]">
              PIN
            </span>
            <span className="font-tech font-bold text-base tracking-[0.12em] text-[#F4A928]">
              {state.pin}
            </span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#5ECE7B]" strokeWidth={1.5} />
            ) : (
              <Copy className="w-3 h-3 text-[#aaa398]" strokeWidth={1.5} />
            )}
          </button>

          <div className="flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#1c1a18] border border-[#efe9de]/8 text-sm font-medium tabular-nums">
            <span className="w-2 h-2 rounded-full bg-[#4cc38a]" />
            <Users className="w-4 h-4 text-[#F4A928]" strokeWidth={1.5} />
            <span className="text-[#efe9de]">{state.playerCount}</span>
          </div>

          <button
            type="button"
            onClick={() => void sendControl("toggleMascot")}
            className={`px-4 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
              state.showMascot
                ? "bg-[#F4A928]/18 border-[#F4A928] text-[#F4A928]"
                : "bg-[#1c1a18] border-[#efe9de]/8 text-[#aaa398] hover:text-[#efe9de]"
            }`}
            title="Toggle post-reveal mascot visibility"
          >
            {state.showMascot ? "Fox on" : "Fox off"}
          </button>

          <button
            type="button"
            onClick={() => void sendControl("toggleLock")}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              state.locked
                ? "bg-[#E5534B]/18 border-[#E5534B] text-[#F07870]"
                : "bg-[#1c1a18] border-[#efe9de]/8 text-[#aaa398] hover:text-[#efe9de]"
            }`}
            title={state.locked ? "Unlock room" : "Lock room"}
          >
            {state.locked ? <Lock className="w-4 h-4" strokeWidth={1.5} /> : <Unlock className="w-4 h-4" strokeWidth={1.5} />}
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="p-2 rounded-xl bg-[#1c1a18] border border-[#efe9de]/8 text-[#aaa398] hover:text-[#efe9de] cursor-pointer"
            title={soundOn ? "Mute chimes" : "Enable chimes"}
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-[#F4A928]" strokeWidth={1.5} /> : <VolumeX className="w-4 h-4" strokeWidth={1.5} />}
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="hidden sm:flex p-2 rounded-xl bg-[#1c1a18] border border-[#efe9de]/8 text-[#aaa398] hover:text-[#efe9de] cursor-pointer"
            title={isFullscreen ? "Exit fullscreen" : "Projector fullscreen"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" strokeWidth={1.5} /> : <Maximize2 className="w-4 h-4" strokeWidth={1.5} />}
          </button>
        </div>
      </header>

      {error ? (
        <div className="relative z-20 bg-[#2B1212] border-b border-[#E5534B]/50 px-6 py-2.5 text-sm text-[#F07870] text-center font-medium">
          {error}
        </div>
      ) : null}

      <main className="relative z-10 flex-1 page-wrap py-8 flex flex-col">
        {/* ================= STAGE 1: LOBBY ================= */}
        {state.status === "lobby" ? (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch animate-fade-up">
            {/* Left Bezel: QR Beacon & PIN */}
            <div className="lg:col-span-5 rounded-2xl surface-gold-card hud-corners border border-[#F4A928]/30 p-8 text-center flex flex-col justify-center gap-8">
              <div>
                <p className="font-mono-tech text-xs sm:text-sm uppercase tracking-[0.12em] text-[#F3D49B]">
                  Scan to join, or enter the PIN at the REIGNITE site
                </p>

                <div className="mt-5 relative inline-block p-4 rounded-2xl bg-[#F5F1E8] shadow-[0_20px_48px_-14px_rgba(244,169,40,0.45)]">
                  <span className="absolute -top-1.5 -left-1.5 w-4 h-4 border-t-2 border-l-2 border-[#F4A928] rounded-tl" />
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 border-t-2 border-r-2 border-[#F4A928] rounded-tr" />
                  <span className="absolute -bottom-1.5 -left-1.5 w-4 h-4 border-b-2 border-l-2 border-[#F4A928] rounded-bl" />
                  <span className="absolute -bottom-1.5 -right-1.5 w-4 h-4 border-b-2 border-r-2 border-[#F4A928] rounded-br" />
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR code to join room ${state.pin}`}
                      className="w-56 h-56 sm:w-60 sm:h-60 rounded-xl"
                    />
                  ) : (
                    <div className="w-56 h-56 bg-[#E5DFD2] rounded-xl" />
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#aaa398] mb-2">
                    Game PIN
                  </p>
                  <div className="grid grid-cols-6 gap-2" aria-label={`Game PIN ${formattedPin}`}>
                    {state.pin.split("").map((d, i) => (
                      <span
                        key={i}
                        className="score-cell h-18 sm:h-20 rounded-lg flex items-center justify-center text-3xl sm:text-4xl text-[#FFD37A] border-[#F4A928]/45 shadow-[0_0_20px_-8px_rgba(244,169,40,0.65)]"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full py-3 px-4 rounded-2xl bg-[#161310] border border-[#F4A928]/25 hover:border-[#F4A928]/70 text-xs font-medium text-[#efe9de] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-[#5ECE7B]" strokeWidth={1.5} />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#F4A928]" strokeWidth={1.5} />
                  )}
                  <span className="truncate">
                    {copied ? "Join link copied" : joinUrl || "Copy join link"}
                  </span>
                </button>
              </div>
            </div>

            {/* Right Arena: Title, Challengers & Sparks */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#F4A928]">
                    {state.totalQuestions} questions ready
                  </span>
                  <h1 className="font-poster font-extrabold uppercase leading-[0.88] text-4xl sm:text-5xl lg:text-[68px] text-[#efe9de] mt-3">
                    {state.quizTitle}
                  </h1>
                </div>
                {state.showMascot ? (
                  <img
                    src="/brand/mascot.png"
                    alt="REIGNITE Mascot"
                    className="w-24 h-24 sm:w-28 sm:h-28 object-contain shrink-0"
                  />
                ) : null}
              </div>

              <div className="flex-1 rounded-2xl surface-glass border border-[#efe9de]/8 p-6 min-h-[290px] flex flex-col">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#efe9de]/8">
                  <h2 className="font-display text-lg font-medium text-[#efe9de] flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#F4A928]" strokeWidth={1.5} />
                    <span>
                      In the lobby{" "}
                      <span className="font-mono text-[#aaa398]">{state.playerCount}</span>
                    </span>
                  </h2>
                  {state.locked ? (
                    <span className="px-2.5 py-1 rounded-lg bg-[#E5534B]/15 border border-[#E5534B]/40 text-[11px] font-medium text-[#F07870]">
                      Room locked
                    </span>
                  ) : (
                    <span className="text-xs text-[#aaa398]">
                      Click × on a name to moderate
                    </span>
                  )}
                </div>

                {state.players.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-8 gap-3">
                    <p className="font-display text-2xl sm:text-3xl text-[#efe9de]">
                      Waiting for the first player
                    </p>
                    <p className="text-sm text-[#aaa398] max-w-md">
                      Phones join with the QR code or the 6-digit PIN. Names show up here as they arrive.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 content-start overflow-y-auto max-h-[280px] pr-1">
                    {state.players.map((p) => (
                      <div
                        key={p.id}
                        className="animate-pop-in tech-scan-card group inline-flex items-center gap-2.5 pl-2 pr-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#1D1710] to-[#12100C] border border-[#F4A928]/25 hover:border-[#F4A928]/70 text-sm font-semibold text-[#efe9de] transition-all shadow-[0_4px_16px_-6px_rgba(0,0,0,0.75)]"
                      >
                        <PlayerAvatar avatar={p.avatar} size="sm" />
                        <span>{p.nickname}</span>
                        <button
                          type="button"
                          onClick={() => void sendControl("kickPlayer", p.id)}
                          className="text-[#8a847a] hover:text-[#F07870] cursor-pointer ml-0.5"
                          title={`Remove ${p.nickname}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {state.sparks.length > 0 ? (
                  <div className="mt-auto pt-4 border-t border-[#efe9de]/8 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[#aaa398] mr-1">
                      Sparks
                    </span>
                    {state.sparks.slice(0, 8).map((sp) => (
                      <span
                        key={sp.id}
                        className="animate-pop-in inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-lg bg-[#1c1a18] border border-[#efe9de]/8 text-xs font-medium text-[#efe9de]"
                      >
                        <PlayerAvatar avatar={sp.avatar} size="xs" />
                        <SparkIcon kind={sp.kind} />
                        <span>{sp.nickname}</span>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex items-center justify-end gap-4">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void sendControl("start")}
                  className="btn-shimmer btn-amber-pill h-14 px-9 rounded-xl disabled:opacity-50 font-display font-bold tracking-wide text-lg inline-flex items-center gap-3 cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" strokeWidth={1.5} />
                  <span>Start quiz</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* ================= STAGE 2 & 3: QUESTION + REVEAL ================= */}
        {(state.status === "question" || state.status === "reveal") && q ? (
          <div className="flex-1 flex flex-col justify-between gap-5 animate-fade-up">
            {/* Top Status HUD */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="px-4 py-1.5 rounded-xl bg-[#161310] border border-[#F4A928]/25 font-display font-bold text-sm text-[#F4A928]">
                  Question <span className="font-tech">{q.orderIndex + 1}/{q.totalQuestions}</span>
                </span>
                {q.doublePoints ? (
                  <span className="px-4 py-1.5 rounded-xl bg-[#F4A928]/18 border border-[#F4A928] font-mono-tech text-xs font-bold uppercase tracking-wider text-[#F4A928] inline-flex items-center gap-1.5 shadow-[0_0_20px_-6px_rgba(244,169,40,0.6)]">
                    <Zap className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Double points
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-4">
                <div className="px-4 py-2 rounded-xl bg-[#161310] border border-[#F4A928]/25 text-sm flex items-center gap-2">
                  <span className="font-tech font-bold text-[#efe9de] tabular-nums">
                    {state.answeredCount} / {state.playerCount}
                  </span>
                  <span className="font-mono-tech text-[#aaa398] text-[11px] uppercase tracking-wider">
                    answered
                  </span>
                </div>

                {state.status === "question" ? (
                  <div
                    className={`score-cell w-20 h-16 rounded-lg flex items-center justify-center text-3xl transition-colors ${
                      secondsLeft <= 5
                        ? "text-[#e5484d] border-[#e5484d]/60"
                        : "text-[#FFD37A] border-[#F4A928]/50"
                    }`}
                  >
                    {secondsLeft}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Animated Timer Progress Rail */}
            {state.status === "question" ? (
              <div className="w-full h-2.5 rounded-full bg-[#161310] border border-[#F4A928]/20 overflow-hidden p-0.5">
                <div
                  className={`h-full w-full origin-left transition-[transform,background-color] duration-300 rounded-full ${
                    secondsLeft <= 5 ? "bg-[#e5484d]" : "bg-[#F4A928]"
                  }`}
                  style={{
                    transform: `scaleX(${Math.min(1, Math.max(0, secondsLeft / q.timeLimitSec))})`,
                  }}
                />
              </div>
            ) : null}

            {/* Monumental Question Stage Card */}
            <div className="rounded-2xl surface-glass hud-corners border border-[#F4A928]/25 p-8 sm:p-10 text-center">
              <h2 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-medium text-[#efe9de] leading-[1.18] tracking-tight">
                {q.prompt}
              </h2>
            </div>

            {/* Answer Distribution Chart & MVP Spotlight (on Reveal) */}
            {state.status === "reveal" && state.optionCounts ? (
              <div className="rounded-2xl surface-glass border border-[#efe9de]/8 p-5 sm:p-6 space-y-5 animate-fade-up">
                {state.fastestPlayer ? (
                  <div className="flex items-center justify-center">
                    <span className="inline-flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-lg bg-[#262421] border border-[#efe9de]/10 text-xs sm:text-sm font-medium text-[#efe9de]">
                      <PlayerAvatar avatar={state.fastestPlayer.avatar} size="sm" />
                      <Zap className="w-4 h-4 text-[#F4A928]" strokeWidth={1.5} />
                      Fastest right answer:{" "}
                      <span className="text-[#efe9de]">{state.fastestPlayer.nickname}</span>
                      <span className="text-[#F4A928] tabular-nums">
                        ({(state.fastestPlayer.responseMs / 1000).toFixed(2)}s)
                      </span>
                    </span>
                  </div>
                ) : null}

                <div
                  className={`grid gap-4 items-end h-36 ${
                    q.options.length === 2 ? "grid-cols-2 max-w-xl mx-auto" : "grid-cols-4"
                  }`}
                >
                  {q.options.map((_opt, idx) => {
                    const count = state.optionCounts?.[idx] ?? 0;
                    const pct = Math.max(8, Math.round((count / maxVote) * 100));
                    const isRight = idx === q.correctIndex;
                    const st = OPTION_STYLES[idx % OPTION_STYLES.length];
                    return (
                      <div key={idx} className="flex flex-col items-center h-full justify-end gap-2">
                        <span className="font-display text-lg font-medium text-[#efe9de] flex items-center gap-1.5 tabular-nums">
                          {count}
                          {isRight ? (
                            <CheckCircle2 className="w-4 h-4 text-[#5ECE7B]" strokeWidth={1.5} />
                          ) : null}
                        </span>
                        <div className="w-full max-w-[96px] bg-[#161513] rounded-t-xl h-24 flex items-end overflow-hidden border border-[#efe9de]/8 p-1">
                          <div
                            className={`w-full h-full origin-bottom rounded-t-lg transition-[transform,opacity] duration-500 ${st.barBg} ${
                              isRight ? "opacity-100" : "opacity-40"
                            }`}
                            style={{ transform: `scaleY(${(count === 0 ? 5 : pct) / 100})` }}
                          />
                        </div>
                        <span className={`text-xs font-medium ${isRight ? "text-[#5ECE7B]" : "text-[#aaa398]"}`}>
                          {st.symbol} {st.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {q.explanation ? (
                  <p className="pt-4 border-t border-[#efe9de]/8 text-sm sm:text-base text-[#efe9de] text-center max-w-3xl mx-auto leading-relaxed">
                    {q.explanation}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Options Arena Grid */}
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
              {q.options.map((opt, idx) => {
                const st = OPTION_STYLES[idx % OPTION_STYLES.length];
                const isRevealed = state.status === "reveal";
                const isCorrect = idx === q.correctIndex;
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border-2 border-b-4 p-5 sm:p-6 flex items-center gap-4 transition-[opacity,background-color,border-color,box-shadow] duration-300 ${
                      isRevealed
                        ? isCorrect
                          ? "bg-gradient-to-br from-[#13311C] to-[#0B1D11] border-[#34A853] border-b-[#1D6A32] shadow-[0_0_38px_-6px_rgba(52,168,83,0.5)]"
                          : "bg-[#12110F] border-[#efe9de]/8 opacity-40"
                        : `${st.bg} ${st.border} ${st.glow}`
                    }`}
                  >
                    <span
                      className={`w-12 h-12 rounded-xl shrink-0 font-display font-bold text-lg flex items-center justify-center ${st.badgeBg}`}
                    >
                      {st.symbol}
                    </span>
                    <span className="font-display text-lg sm:text-2xl font-semibold text-[#efe9de] flex-1 leading-snug">
                      {opt}
                    </span>
                    {isRevealed && isCorrect ? (
                      <CheckCircle2 className="w-7 h-7 text-[#5ECE7B] shrink-0" strokeWidth={1.75} />
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Host Bottom Action Bar */}
            <div className="flex items-center justify-end gap-3 pt-1">
              {state.status === "question" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void sendControl("reveal")}
                  className="tactile-pad h-12 px-6 rounded-xl bg-[#181512] border border-[#F4A928]/35 border-b-[#6B4B16] hover:border-[#F4A928] text-[#efe9de] font-display font-bold text-sm transition-colors cursor-pointer"
                >
                  Reveal answer
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void sendControl("leaderboard")}
                  className="btn-shimmer btn-amber-pill tactile-pad border border-[#FFE19E]/30 border-b-[#9A5B09] h-14 px-8 rounded-xl font-display font-bold tracking-wide text-base inline-flex items-center gap-2 cursor-pointer"
                >
                  <Trophy className="w-5 h-5" strokeWidth={1.75} />
                  <span>Show the standings</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>
        ) : null}

        {/* ================= STAGE 4: LIVE LEADERBOARD ================= */}
        {state.status === "leaderboard" ? (
          <div className="flex-1 flex flex-col justify-between gap-6 max-w-4xl w-full mx-auto animate-fade-up">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-mono-tech text-xs uppercase tracking-[0.18em] text-[#F4A928]">
                  After question {state.currentQIdx + 1} of {state.totalQuestions}
                </p>
                <h1 className="font-poster font-extrabold uppercase leading-[0.85] text-6xl sm:text-[88px] text-[#efe9de] mt-3">
                  Standings<span className="text-[#F4A928]">.</span>
                </h1>
              </div>
              {state.showMascot ? (
                <img
                  src="/brand/mascot.png"
                  alt="REIGNITE Mascot"
                  className="w-20 h-20 object-contain"
                />
              ) : null}
            </div>

            <div className="space-y-3 flex-1">
              {state.leaderboard.slice(0, 10).map((entry, idx) => {
                const topScore = Math.max(1, state.leaderboard[0]?.score ?? 1);
                const barPct = Math.max(5, Math.round((entry.score / topScore) * 100));
                return (
                  <div
                    key={entry.playerId}
                    style={{ animationDelay: `${idx * 45}ms` }}
                    className={`animate-fade-up tech-scan-card relative isolate overflow-hidden rounded-2xl px-5 py-4 border flex items-center justify-between gap-4 transition ${
                      entry.rank === 1
                        ? "bg-gradient-to-r from-[#281D0F] via-[#1C160E] to-[#13110E] border-[#F4A928] shadow-[inset_3px_0_0_#F4A928,0_0_28px_-10px_rgba(244,169,40,0.55)]"
                        : entry.rank <= 3
                        ? "bg-[#191612] border-[#F4A928]/25"
                        : "bg-[#12110F] border-[#efe9de]/10"
                    }`}
                  >
                    <div
                      className="pointer-events-none absolute inset-0 origin-left bg-gradient-to-r from-[#F4A928]/14 to-transparent transition-transform duration-700"
                      style={{ transform: `scaleX(${barPct / 100})` }}
                    />
                    <div className="relative z-10 flex items-center gap-4 min-w-0">
                      <span
                        className={`w-10 font-tech font-extrabold text-3xl leading-none text-center shrink-0 ${
                          entry.rank === 1 ? "text-[#FFD37A]" : "text-[#8a847a]"
                        }`}
                      >
                        {entry.rank}
                      </span>
                      <PlayerAvatar avatar={entry.avatar} size="md" />
                      <span className="font-display font-bold text-lg text-[#efe9de] truncate">
                        {entry.nickname}
                      </span>
                      {entry.rankDelta > 0 ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-[#34A853]/18 border border-[#34A853]/45 text-[11px] font-medium text-[#5ECE7B]">
                          <TrendingUp className="w-3 h-3" strokeWidth={1.5} />+{entry.rankDelta}
                        </span>
                      ) : entry.rankDelta < 0 ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-[#E5534B]/12 border border-[#E5534B]/35 text-[11px] font-medium text-[#F07870]">
                          <TrendingDown className="w-3 h-3" strokeWidth={1.5} />
                          {entry.rankDelta}
                        </span>
                      ) : null}
                      {entry.streak >= 2 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#F4A928]/15 border border-[#F4A928]/35 font-mono-tech text-xs font-bold text-[#F4A928]">
                          <Flame className="w-3.5 h-3.5" strokeWidth={1.5} />
                          {entry.streak}x
                        </span>
                      ) : null}
                    </div>

                    <div className="relative z-10 flex items-center gap-4 shrink-0">
                      {entry.lastDelta > 0 ? (
                        <span className="font-mono-tech text-xs sm:text-sm font-bold text-[#5ECE7B] tabular-nums">
                          +{entry.lastDelta}
                        </span>
                      ) : null}
                      <span className="score-cell h-12 px-4 rounded-lg inline-flex items-center text-2xl sm:text-3xl text-[#FFD37A]">
                        {entry.score.toLocaleString("en-US")}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => void sendControl("next")}
                className="btn-shimmer btn-amber-pill tactile-pad border border-[#FFE19E]/30 border-b-[#9A5B09] h-14 px-8 rounded-xl font-display font-bold tracking-wide text-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <span>
                  {state.currentQIdx + 1 >= state.totalQuestions
                    ? "Reveal the podium"
                    : "Next question"}
                </span>
                <ArrowRight className="w-5 h-5" strokeWidth={2} />
              </button>
            </div>
          </div>
        ) : null}

        {/* ================= STAGE 5: FINAL PODIUM ================= */}
        {state.status === "finished" ? (
          <div className="flex-1 flex flex-col items-center justify-between gap-8 py-4 animate-fade-up">
            <div className="text-center space-y-2">
              <span className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#F4A928]">
                Final results // {state.quizTitle}
              </span>
              <h1 className="font-poster font-extrabold uppercase leading-[0.85] text-6xl sm:text-[108px] text-[#efe9de] pt-2">
                <span className="wordmark-letter">The podium</span>
                <span className="text-[#F4A928] drop-shadow-[0_0_24px_rgba(244,169,40,0.8)]">.</span>
              </h1>
            </div>

            <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
              <div
                className={`${
                  state.showMascot ? "md:col-span-9" : "md:col-span-12"
                } grid grid-cols-3 gap-4 items-end`}
              >
                {/* 2nd Place */}
                <div className="flex flex-col items-center animate-fade-up">
                  {podium[1] ? (
                    <>
                      <PlayerAvatar avatar={podium[1].avatar} size="lg" className="mb-2" />
                      <p className="font-display font-bold text-lg sm:text-xl text-[#efe9de] text-center truncate max-w-full mb-1">
                        {podium[1].nickname}
                      </p>
                      <p className="font-mono-tech text-sm text-[#cbd5e1] mb-3 tabular-nums">
                        {podium[1].score.toLocaleString()} pts
                      </p>
                    </>
                  ) : null}
                  <div className="w-full h-40 rounded-t-2xl podium-silver hud-corners border border-[#cbd5e1]/30 flex flex-col items-center justify-center">
                    <span className="font-tech font-extrabold text-6xl text-[#cbd5e1]">
                      2
                    </span>
                  </div>
                </div>

                {/* 1st Place */}
                <div className="flex flex-col items-center animate-fade-up">
                  {podium[0] ? (
                    <>
                      <div className="clip-chamfer w-11 h-11 bg-[#F4A928]/20 border border-[#F4A928]/60 flex items-center justify-center mb-2 shadow-[0_0_24px_-4px_rgba(244,169,40,0.75)]">
                        <Crown className="w-5 h-5 text-[#FFD37A]" strokeWidth={1.75} />
                      </div>
                      <PlayerAvatar avatar={podium[0].avatar} size="xl" className="mb-2 ring-2 ring-[#F4A928]/60" />
                      <p className="font-display font-bold text-2xl sm:text-3xl text-[#FFD37A] text-center truncate max-w-full mb-1">
                        {podium[0].nickname}
                      </p>
                      <p className="font-mono-tech text-base font-bold text-[#efe9de] mb-3 tabular-nums">
                        {podium[0].score.toLocaleString()} pts
                      </p>
                    </>
                  ) : null}
                  <div className="w-full h-56 rounded-t-2xl podium-gold hud-corners border-2 border-[#F4A928] flex flex-col items-center justify-center">
                    <span className="font-tech font-extrabold text-7xl sm:text-8xl text-gold-shimmer">
                      1
                    </span>
                  </div>
                </div>

                {/* 3rd Place */}
                <div className="flex flex-col items-center animate-fade-up">
                  {podium[2] ? (
                    <>
                      <PlayerAvatar avatar={podium[2].avatar} size="lg" className="mb-2" />
                      <p className="font-display font-bold text-lg sm:text-xl text-[#efe9de] text-center truncate max-w-full mb-1">
                        {podium[2].nickname}
                      </p>
                      <p className="font-mono-tech text-sm text-[#f5b076] mb-3 tabular-nums">
                        {podium[2].score.toLocaleString()} pts
                      </p>
                    </>
                  ) : null}
                  <div className="w-full h-28 rounded-t-2xl podium-bronze hud-corners border border-[#d97706]/35 flex flex-col items-center justify-center">
                    <span className="font-tech font-extrabold text-5xl text-[#f5b076]">
                      3
                    </span>
                  </div>
                </div>
              </div>

              {state.showMascot ? (
                <div className="md:col-span-3 flex justify-center">
                  <img
                    src="/brand/mascot.png"
                    alt="REIGNITE Mascot"
                    className="w-44 h-44 object-contain"
                  />
                </div>
              ) : null}
            </div>

            {/* Rest of Top 10 */}
            {state.leaderboard.length > 3 ? (
              <div className="w-full max-w-3xl rounded-2xl surface-glass hud-corners border border-[#F4A928]/25 p-5 space-y-2">
                {state.leaderboard.slice(3, 10).map((entry) => (
                  <div
                    key={entry.playerId}
                    className="flex items-center justify-between text-sm py-2 px-3 rounded-xl hover:bg-[#1c1a18] transition-colors"
                  >
                    <span className="text-[#efe9de] font-medium inline-flex items-center gap-2">
                      <strong className="font-tech text-[#F4A928] tabular-nums">#{entry.rank}</strong>
                      <PlayerAvatar avatar={entry.avatar} size="xs" />
                      <span>{entry.nickname}</span>
                    </span>
                    <span className="font-tech font-bold text-[#efe9de] tabular-nums">
                      {entry.score.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={exportResultsCsv}
                className="tactile-pad h-12 px-5 rounded-xl bg-[#181512] border border-[#F4A928]/35 border-b-[#6B4B16] hover:border-[#F4A928] text-[#efe9de] font-display font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#F4A928]" strokeWidth={1.5} />
                <span>Download results (.csv)</span>
              </button>
              <Link
                href="/"
                className="btn-shimmer btn-amber-pill tactile-pad border border-[#FFE19E]/30 border-b-[#9A5B09] h-12 px-6 rounded-xl font-display font-bold text-sm inline-flex items-center gap-2"
              >
                <span>Back to home</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </Link>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
