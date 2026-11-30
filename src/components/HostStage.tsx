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
  Sparkles,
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
  if (kind === "bolt") return <Zap className="w-3.5 h-3.5 text-[#F4A928]" />;
  if (kind === "flame") return <Flame className="w-3.5 h-3.5 text-[#F07870]" />;
  if (kind === "rocket") return <Rocket className="w-3.5 h-3.5 text-[#58C9C3]" />;
  return <ThumbsUp className="w-3.5 h-3.5 text-[#5ECE7B]" />;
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
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center gap-6 relative bg-[#090909]">
        <div className="pointer-events-none fixed inset-0 bg-stage-grid opacity-45" />
        <BrandMark />
        <div className="relative z-10 max-w-md rounded-3xl surface-glass border border-[#352E23] p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            Organiser Host Access Required
          </h1>
          <p className="text-sm text-[#A5A5A5] leading-relaxed">
            Sign in with an authorised IEEE CS GITAM email on the Launchpad to control room{" "}
            <span className="text-[#F4A928] font-bold">{pin}</span>. Players should join via the arena entry!
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/play/${pin}`}
              className="btn-shimmer inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#F4A928] text-[#090909] font-display font-bold text-sm"
            >
              Join as Player
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#181612] border border-[#2F2A20] text-white font-display font-bold text-sm"
            >
              Back to Launchpad
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5 relative bg-[#090909]">
        <div className="pointer-events-none fixed inset-0 bg-stage-grid opacity-45" />
        <BrandMark />
        <div className="relative z-10 flex items-center gap-3 px-5 py-3 rounded-2xl surface-glass border border-[#2E2B24] text-sm text-[#F3D49B]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F4A928] animate-ping" />
          <span>{error || "Connecting to live auditorium stage..."}</span>
        </div>
      </div>
    );
  }

  const q = state.currentQuestion;
  const podium = state.leaderboard.slice(0, 3);
  const formattedPin = `${state.pin.slice(0, 3)} ${state.pin.slice(3)}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#090909] text-[#F5F1E8] relative overflow-hidden">
      {/* Stage Ambient Spotlight & Grid */}
      <div className="pointer-events-none fixed inset-0 bg-stage-grid opacity-50" />
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(65% 42% at 50% 0%, rgba(244, 169, 40, 0.13), transparent 72%), radial-gradient(45% 40% at 85% 95%, rgba(217, 154, 50, 0.06), transparent 70%)",
        }}
      />

      {/* Auditorium Broadcast Control Bar */}
      <header className="relative z-20 border-b border-[#242019] bg-[#0B0A09]/85 backdrop-blur-xl px-5 sm:px-8 h-18 flex items-center justify-between gap-4">
        <BrandMark compact />

        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={handleCopyLink}
            className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#151310] border border-[#322C20] hover:border-[#F4A928] transition-colors cursor-pointer"
            title="Copy player join link"
          >
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#A5A5A5]">
              PIN
            </span>
            <span className="font-display font-bold text-base tracking-[0.16em] text-[#F4A928]">
              {state.pin}
            </span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#5ECE7B]" />
            ) : (
              <Copy className="w-3 h-3 text-[#77736C]" />
            )}
          </button>

          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#151310] border border-[#2E2B24] text-sm font-semibold tabular-nums">
            <span className="w-2 h-2 rounded-full bg-[#5ECE7B] animate-pulse" />
            <Users className="w-4 h-4 text-[#F4A928]" />
            <span className="text-white">{state.playerCount}</span>
          </div>

          <button
            type="button"
            onClick={() => void sendControl("toggleMascot")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              state.showMascot
                ? "bg-[#F4A928]/18 border-[#F4A928] text-[#F4A928] shadow-[0_0_18px_-6px_rgba(244,169,40,0.6)]"
                : "bg-[#151310] border-[#2E2B24] text-[#A5A5A5] hover:text-white"
            }`}
            title="Toggle post-reveal mascot visibility"
          >
            {state.showMascot ? "Mascot: ON" : "Mascot: OFF"}
          </button>

          <button
            type="button"
            onClick={() => void sendControl("toggleLock")}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              state.locked
                ? "bg-[#E5534B]/18 border-[#E5534B] text-[#F07870]"
                : "bg-[#151310] border-[#2E2B24] text-[#A5A5A5] hover:text-white"
            }`}
            title={state.locked ? "Unlock room" : "Lock room"}
          >
            {state.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="p-2 rounded-xl bg-[#151310] border border-[#2E2B24] text-[#A5A5A5] hover:text-white cursor-pointer"
            title={soundOn ? "Mute chimes" : "Enable chimes"}
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-[#F4A928]" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="hidden sm:flex p-2 rounded-xl bg-[#151310] border border-[#2E2B24] text-[#A5A5A5] hover:text-white cursor-pointer"
            title={isFullscreen ? "Exit fullscreen" : "Projector fullscreen"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {error ? (
        <div className="relative z-20 bg-[#2B1212] border-b border-[#E5534B]/50 px-6 py-2.5 text-sm text-[#F07870] text-center font-medium">
          {error}
        </div>
      ) : null}

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-7 sm:py-9 flex flex-col">
        {/* ================= STAGE 1: LOBBY ================= */}
        {state.status === "lobby" ? (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch animate-fade-up">
            {/* Left Bezel: QR Beacon & PIN */}
            <div className="lg:col-span-5 rounded-3xl surface-gold-card border border-[#4B3B22] p-7 text-center flex flex-col justify-between gap-5">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4A928]/12 border border-[#F4A928]/35 text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A928]">
                  <Sparkles className="w-3 h-3" />
                  Scan QR or Enter PIN
                </span>

                <div className="mt-5 relative inline-block p-3.5 rounded-3xl bg-[#F5F1E8] shadow-[0_20px_50px_-15px_rgba(244,169,40,0.4)]">
                  {/* Viewfinder framing corners */}
                  <span className="absolute -top-1.5 -left-1.5 w-5 h-5 border-t-2 border-l-2 border-[#F4A928] rounded-tl-lg" />
                  <span className="absolute -top-1.5 -right-1.5 w-5 h-5 border-t-2 border-r-2 border-[#F4A928] rounded-tr-lg" />
                  <span className="absolute -bottom-1.5 -left-1.5 w-5 h-5 border-b-2 border-l-2 border-[#F4A928] rounded-bl-lg" />
                  <span className="absolute -bottom-1.5 -right-1.5 w-5 h-5 border-b-2 border-r-2 border-[#F4A928] rounded-br-lg" />
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR code to join room ${state.pin}`}
                      className="w-56 h-56 sm:w-60 sm:h-60 rounded-xl"
                    />
                  ) : (
                    <div className="w-56 h-56 bg-[#E5DFD2] animate-pulse rounded-xl" />
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="bg-[#090909]/95 border border-[#3B3121] rounded-2xl py-4 px-5 shadow-inner">
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#A5A5A5] mb-1">
                    Game PIN
                  </p>
                  <p className="font-display text-5xl sm:text-6xl font-bold tracking-[0.14em] text-gold-gradient tabular-nums">
                    {formattedPin}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full py-3 px-4 rounded-2xl bg-[#161410] border border-[#2F2A20] hover:border-[#F4A928]/70 text-xs font-semibold text-[#F5F1E8] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-[#5ECE7B]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#F4A928]" />
                  )}
                  <span className="truncate">
                    {copied ? "Join Link Copied to Clipboard!" : joinUrl || "Copy Join URL"}
                  </span>
                </button>
              </div>
            </div>

            {/* Right Arena: Title, Challengers & Sparks */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#191610] border border-[#332C20] text-[11px] font-bold uppercase tracking-[0.2em] text-[#F4A928]">
                    {state.totalQuestions} Questions Ready
                  </span>
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-white mt-2.5 leading-tight">
                    {state.quizTitle}
                  </h1>
                </div>
                {state.showMascot ? (
                  <img
                    src="/brand/mascot.png"
                    alt="REIGNITE Mascot"
                    className="w-24 h-24 sm:w-28 sm:h-28 object-contain shrink-0 animate-float-slow drop-shadow-[0_12px_28px_rgba(244,169,40,0.3)]"
                  />
                ) : null}
              </div>

              <div className="flex-1 rounded-3xl surface-glass border border-[#2E2B24] p-6 min-h-[290px] flex flex-col">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#242019]">
                  <h2 className="font-display text-lg font-bold text-white flex items-center gap-2.5">
                    <Users className="w-5 h-5 text-[#F4A928]" />
                    <span>
                      Lobby Roster ({state.playerCount}{" "}
                      {state.playerCount === 1 ? "player" : "players"})
                    </span>
                  </h2>
                  {state.locked ? (
                    <span className="px-2.5 py-1 rounded-full bg-[#E5534B]/15 border border-[#E5534B]/40 text-[11px] font-bold text-[#F07870] uppercase tracking-wider">
                      Room Locked
                    </span>
                  ) : (
                    <span className="text-xs text-[#77736C]">
                      Click × on a name to moderate
                    </span>
                  )}
                </div>

                {state.players.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-8 gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-[#F4A928]/12 border border-[#F4A928]/35 flex items-center justify-center animate-pulse-gold">
                      <Users className="w-6 h-6 text-[#F4A928]" />
                    </div>
                    <p className="font-editorial italic text-2xl sm:text-3xl text-[#F3D49B]">
                      Waiting for challengers to scan in...
                    </p>
                    <p className="text-sm text-[#A5A5A5] max-w-md">
                      Students can join directly from their phones using the QR code or the 6-digit PIN.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2.5 content-start overflow-y-auto max-h-[280px] pr-1">
                    {state.players.map((p) => (
                      <div
                        key={p.id}
                        className="animate-pop-in group inline-flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-[#191815] border border-[#322C22] hover:border-[#F4A928]/50 text-sm font-semibold text-[#F5F1E8] transition-all"
                      >
                        <PlayerAvatar avatar={p.avatar} size="sm" />
                        <span>{p.nickname}</span>
                        <button
                          type="button"
                          onClick={() => void sendControl("kickPlayer", p.id)}
                          className="text-[#77736C] hover:text-[#F07870] cursor-pointer ml-0.5"
                          title={`Remove ${p.nickname}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {state.sparks.length > 0 ? (
                  <div className="mt-auto pt-4 border-t border-[#242019] flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#77736C] mr-1">
                      Live Sparks:
                    </span>
                    {state.sparks.slice(0, 8).map((sp) => (
                      <span
                        key={sp.id}
                        className="animate-pop-in inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-full bg-[#1C160C] border border-[#4B3B1E] text-xs font-semibold text-[#F3D49B] shadow-sm"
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
                  className="btn-shimmer h-15 px-9 rounded-2xl bg-gradient-to-r from-[#F4A928] via-[#F7B747] to-[#E59D22] hover:brightness-105 disabled:opacity-50 text-[#090909] font-display font-bold text-lg inline-flex items-center gap-3 shadow-[0_16px_38px_-12px_rgba(244,169,40,0.65)] cursor-pointer transition-all"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Start Quiz</span>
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
                <span className="px-4 py-1.5 rounded-xl bg-[#161410] border border-[#322C20] font-display font-bold text-sm text-[#F4A928]">
                  Question {q.orderIndex + 1} / {q.totalQuestions}
                </span>
                {q.doublePoints ? (
                  <span className="px-3.5 py-1.5 rounded-xl bg-[#F4A928]/18 border border-[#F4A928] text-xs font-bold uppercase tracking-[0.18em] text-[#F4A928] inline-flex items-center gap-1.5 shadow-[0_0_24px_-6px_rgba(244,169,40,0.6)]">
                    <Sparkles className="w-3.5 h-3.5" />
                    2× Double Points
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-4">
                <div className="px-4 py-2 rounded-xl bg-[#151310] border border-[#2E2B24] text-sm flex items-center gap-2.5">
                  <span className="font-display font-bold text-white tabular-nums">
                    {state.answeredCount} / {state.playerCount}
                  </span>
                  <span className="text-[#A5A5A5] text-xs uppercase tracking-wider">
                    answered
                  </span>
                </div>

                {state.status === "question" ? (
                  <div
                    className={`w-16 h-16 rounded-2xl border-2 flex items-center justify-center font-display text-3xl font-bold tabular-nums transition-all ${
                      secondsLeft <= 5
                        ? "bg-[#2C1111] border-[#E5534B] text-[#F07870] animate-pulse shadow-[0_0_28px_-4px_rgba(229,83,75,0.65)]"
                        : "bg-[#19140C] border-[#F4A928] text-[#F4A928] shadow-[0_0_28px_-6px_rgba(244,169,40,0.5)]"
                    }`}
                  >
                    {secondsLeft}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Animated Timer Progress Rail */}
            {state.status === "question" ? (
              <div className="w-full h-2.5 rounded-full bg-[#161512] border border-[#2B261E] overflow-hidden p-0.5">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    secondsLeft <= 5
                      ? "bg-gradient-to-r from-[#E5534B] to-[#FF7B73]"
                      : "bg-gradient-to-r from-[#D99A32] via-[#F4A928] to-[#F3D49B]"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, Math.round((secondsLeft / q.timeLimitSec) * 100))
                    )}%`,
                  }}
                />
              </div>
            ) : null}

            {/* Monumental Question Stage Card */}
            <div className="rounded-3xl surface-glass border border-[#352E23] p-7 sm:p-10 text-center">
              <h2 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-bold text-white leading-[1.18] tracking-tight">
                {q.prompt}
              </h2>
            </div>

            {/* Answer Distribution Chart & MVP Spotlight (on Reveal) */}
            {state.status === "reveal" && state.optionCounts ? (
              <div className="rounded-3xl surface-glass border border-[#2D2820] p-5 sm:p-6 space-y-5 animate-fade-up">
                {state.fastestPlayer ? (
                  <div className="flex items-center justify-center">
                    <span className="inline-flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-full bg-gradient-to-r from-[#2B200E] to-[#1A150D] border border-[#F4A928]/55 text-xs sm:text-sm font-bold text-[#F3D49B] shadow-[0_0_24px_-6px_rgba(244,169,40,0.5)]">
                      <PlayerAvatar avatar={state.fastestPlayer.avatar} size="sm" />
                      <Zap className="w-4 h-4 text-[#F4A928]" />
                      Fastest Correct:{" "}
                      <span className="text-white">{state.fastestPlayer.nickname}</span>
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
                        <span className="font-display text-lg font-bold text-white flex items-center gap-1.5 tabular-nums">
                          {count}
                          {isRight ? (
                            <CheckCircle2 className="w-4 h-4 text-[#5ECE7B]" />
                          ) : null}
                        </span>
                        <div className="w-full max-w-[96px] bg-[#141310] rounded-t-xl h-24 flex items-end overflow-hidden border border-[#2A261E] p-1">
                          <div
                            className={`w-full rounded-t-lg transition-all duration-500 ${st.barBg} ${
                              isRight ? "opacity-100 shadow-lg" : "opacity-40"
                            }`}
                            style={{ height: `${count === 0 ? 5 : pct}%` }}
                          />
                        </div>
                        <span className={`text-xs font-bold ${isRight ? "text-[#5ECE7B]" : "text-[#A5A5A5]"}`}>
                          {st.symbol} {st.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {q.explanation ? (
                  <p className="pt-4 border-t border-[#242019] text-sm sm:text-base text-[#F3D49B] text-center max-w-3xl mx-auto leading-relaxed">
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
                    className={`rounded-2xl border-2 p-5 sm:p-6 flex items-center gap-4 transition-all duration-300 ${
                      isRevealed
                        ? isCorrect
                          ? "bg-gradient-to-br from-[#122C1A] to-[#0B1C11] border-[#34A853] ring-1 ring-[#5ECE7B]/40 shadow-[0_0_38px_-6px_rgba(52,168,83,0.42)]"
                          : "bg-[#111110] border-[#24211B] opacity-40"
                        : `${st.bg} ${st.border} ${st.glow}`
                    }`}
                  >
                    <span
                      className={`w-12 h-12 rounded-xl shrink-0 font-display font-bold text-lg flex items-center justify-center ${st.badgeBg}`}
                    >
                      {st.symbol}
                    </span>
                    <span className="font-display text-lg sm:text-2xl font-bold text-white flex-1 leading-snug">
                      {opt}
                    </span>
                    {isRevealed && isCorrect ? (
                      <CheckCircle2 className="w-7 h-7 text-[#5ECE7B] shrink-0" />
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
                  className="h-12 px-6 rounded-2xl bg-[#1A1814] border border-[#3E3526] hover:border-[#F4A928] text-white font-display font-bold text-sm transition-colors cursor-pointer"
                >
                  Reveal Answer Now
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void sendControl("leaderboard")}
                  className="btn-shimmer h-14 px-8 rounded-2xl bg-gradient-to-r from-[#F4A928] to-[#E59D22] text-[#090909] font-display font-bold text-base inline-flex items-center gap-2.5 cursor-pointer shadow-[0_14px_34px_-12px_rgba(244,169,40,0.6)]"
                >
                  <Trophy className="w-5 h-5" />
                  <span>Show Live Leaderboard</span>
                  <ArrowRight className="w-4 h-4" />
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
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#F4A928]">
                  After Question {state.currentQIdx + 1} of {state.totalQuestions}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
                  Live Standings
                </h1>
              </div>
              {state.showMascot ? (
                <img
                  src="/brand/mascot.png"
                  alt="REIGNITE Mascot"
                  className="w-20 h-20 object-contain animate-float-slow"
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
                    className={`animate-fade-up relative overflow-hidden rounded-2xl px-5 py-3.5 border flex items-center justify-between gap-4 transition-all ${
                      entry.rank === 1
                        ? "bg-gradient-to-r from-[#281E0E] via-[#1B150B] to-[#131210] border-[#F4A928] shadow-[0_12px_30px_-14px_rgba(244,169,40,0.5)]"
                        : entry.rank <= 3
                        ? "bg-[#151412] border-[#4A3D25]"
                        : "bg-[#11100E] border-[#24211B]"
                    }`}
                  >
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-[#F4A928]/14 to-transparent transition-all duration-700"
                      style={{ width: `${barPct}%` }}
                    />
                    <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl font-display font-bold text-base flex items-center justify-center shrink-0 ${
                          entry.rank === 1
                            ? "bg-gradient-to-br from-[#FFD074] to-[#F4A928] text-[#090909] shadow-md"
                            : entry.rank === 2
                            ? "bg-gradient-to-br from-[#EFEFEF] to-[#BDBDBD] text-[#090909]"
                            : entry.rank === 3
                            ? "bg-gradient-to-br from-[#E29F5D] to-[#B36B2B] text-[#090909]"
                            : "bg-[#201E1A] text-[#A5A5A5]"
                        }`}
                      >
                        {entry.rank === 1 ? <Crown className="w-4 h-4" /> : entry.rank}
                      </span>
                      <PlayerAvatar avatar={entry.avatar} size="md" />
                      <span className="font-display font-bold text-lg text-white truncate">
                        {entry.nickname}
                      </span>
                      {entry.rankDelta > 0 ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-[#34A853]/18 border border-[#34A853]/45 text-[11px] font-bold text-[#5ECE7B]">
                          <TrendingUp className="w-3 h-3" />+{entry.rankDelta}
                        </span>
                      ) : entry.rankDelta < 0 ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-[#E5534B]/12 border border-[#E5534B]/35 text-[11px] font-semibold text-[#F07870]">
                          <TrendingDown className="w-3 h-3" />
                          {entry.rankDelta}
                        </span>
                      ) : null}
                      {entry.streak >= 2 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F4A928]/15 border border-[#F4A928]/45 text-xs font-bold text-[#F4A928]">
                          <Flame className="w-3.5 h-3.5" />
                          {entry.streak}x
                        </span>
                      ) : null}
                    </div>

                    <div className="relative z-10 flex items-center gap-4 shrink-0">
                      {entry.lastDelta > 0 ? (
                        <span className="text-xs sm:text-sm font-bold text-[#5ECE7B] tabular-nums">
                          +{entry.lastDelta}
                        </span>
                      ) : null}
                      <span className="font-display font-bold text-xl text-white tabular-nums">
                        {entry.score.toLocaleString()}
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
                className="btn-shimmer h-14 px-8 rounded-2xl bg-gradient-to-r from-[#F4A928] to-[#E59D22] text-[#090909] font-display font-bold text-lg inline-flex items-center gap-2.5 cursor-pointer shadow-[0_14px_34px_-12px_rgba(244,169,40,0.6)]"
              >
                <span>
                  {state.currentQIdx + 1 >= state.totalQuestions
                    ? "Reveal Final Podium"
                    : "Next Question"}
                </span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        ) : null}

        {/* ================= STAGE 5: FINAL PODIUM ================= */}
        {state.status === "finished" ? (
          <div className="flex-1 flex flex-col items-center justify-between gap-8 py-4 animate-fade-up">
            <div className="text-center space-y-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#F4A928]/12 border border-[#F4A928]/40 text-xs font-bold uppercase tracking-[0.24em] text-[#F4A928]">
                <Trophy className="w-3.5 h-3.5" />
                Official Results · {state.quizTitle}
              </span>
              <h1 className="font-display text-4xl sm:text-5xl font-bold text-gold-gradient pt-1">
                REIGNITE Champions Podium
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
                      <p className="font-display font-bold text-lg sm:text-xl text-white text-center truncate max-w-full mb-1">
                        {podium[1].nickname}
                      </p>
                      <p className="text-sm text-[#A5A5A5] mb-3 tabular-nums">
                        {podium[1].score.toLocaleString()} pts
                      </p>
                    </>
                  ) : null}
                  <div className="w-full h-38 rounded-t-3xl bg-gradient-to-b from-[#252525] to-[#121212] border border-[#474747] flex flex-col items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                    <span className="font-display text-4xl font-bold text-[#E0E0E0]">
                      2nd
                    </span>
                  </div>
                </div>

                {/* 1st Place */}
                <div className="flex flex-col items-center animate-fade-up">
                  {podium[0] ? (
                    <>
                      <div className="w-10 h-10 rounded-2xl bg-[#F4A928]/15 border border-[#F4A928]/50 flex items-center justify-center mb-1.5 shadow-[0_0_28px_-4px_rgba(244,169,40,0.7)]">
                        <Crown className="w-5 h-5 text-[#F4A928]" />
                      </div>
                      <PlayerAvatar avatar={podium[0].avatar} size="xl" className="mb-2 shadow-[0_0_32px_-6px_rgba(244,169,40,0.65)]" />
                      <p className="font-display font-bold text-2xl sm:text-3xl text-[#F4A928] text-center truncate max-w-full mb-1">
                        {podium[0].nickname}
                      </p>
                      <p className="text-base font-bold text-white mb-3 tabular-nums">
                        {podium[0].score.toLocaleString()} pts
                      </p>
                    </>
                  ) : null}
                  <div className="w-full h-56 rounded-t-3xl bg-gradient-to-b from-[#3A2910] via-[#20170B] to-[#120F0A] border-2 border-[#F4A928] flex flex-col items-center justify-center shadow-[0_0_55px_rgba(244,169,40,0.28),inset_0_1px_0_rgba(243,212,155,0.4)]">
                    <span className="font-display text-5xl sm:text-6xl font-bold text-gold-gradient">
                      1st
                    </span>
                  </div>
                </div>

                {/* 3rd Place */}
                <div className="flex flex-col items-center animate-fade-up">
                  {podium[2] ? (
                    <>
                      <PlayerAvatar avatar={podium[2].avatar} size="lg" className="mb-2" />
                      <p className="font-display font-bold text-lg sm:text-xl text-white text-center truncate max-w-full mb-1">
                        {podium[2].nickname}
                      </p>
                      <p className="text-sm text-[#A5A5A5] mb-3 tabular-nums">
                        {podium[2].score.toLocaleString()} pts
                      </p>
                    </>
                  ) : null}
                  <div className="w-full h-28 rounded-t-3xl bg-gradient-to-b from-[#261B13] to-[#130E0A] border border-[#6E4D2D] flex flex-col items-center justify-center shadow-[inset_0_1px_0_rgba(226,159,93,0.2)]">
                    <span className="font-display text-3xl font-bold text-[#D48A45]">
                      3rd
                    </span>
                  </div>
                </div>
              </div>

              {state.showMascot ? (
                <div className="md:col-span-3 flex justify-center">
                  <img
                    src="/brand/mascot.png"
                    alt="REIGNITE Mascot"
                    className="w-44 h-44 object-contain animate-float-slow drop-shadow-[0_20px_40px_rgba(244,169,40,0.35)]"
                  />
                </div>
              ) : null}
            </div>

            {/* Rest of Top 10 */}
            {state.leaderboard.length > 3 ? (
              <div className="w-full max-w-3xl rounded-3xl surface-glass border border-[#2E2B24] p-5 space-y-2">
                {state.leaderboard.slice(3, 10).map((entry) => (
                  <div
                    key={entry.playerId}
                    className="flex items-center justify-between text-sm py-2 px-3 rounded-xl hover:bg-[#191713] transition-colors"
                  >
                    <span className="text-[#F5F1E8] font-medium inline-flex items-center gap-2.5">
                      <strong className="text-[#F4A928] tabular-nums">#{entry.rank}</strong>
                      <PlayerAvatar avatar={entry.avatar} size="xs" />
                      <span>{entry.nickname}</span>
                    </span>
                    <span className="font-display font-bold text-white tabular-nums">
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
                className="h-12 px-5 rounded-2xl bg-[#161410] border border-[#2E2B24] hover:border-[#F4A928] text-white font-display font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#F4A928]" />
                <span>Download Results CSV</span>
              </button>
              <Link
                href="/"
                className="btn-shimmer h-12 px-6 rounded-2xl bg-[#F4A928] hover:bg-[#f7b747] text-[#090909] font-display font-bold text-sm inline-flex items-center gap-2"
              >
                <span>Back to Launchpad</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
