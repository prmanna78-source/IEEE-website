"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Copy,
  Download,
  Flame,
  Lock,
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

export function HostStage({ pin }: { pin: string }) {
  const [hostSecret, setHostSecret] = useState<string>("");
  const [state, setState] = useState<RoomStatePayload | null>(null);
  const [error, setError] = useState<string>("");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [joinUrl, setJoinUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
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
    const targetUrl = `${window.location.origin}/play/${pin}`;
    setJoinUrl(targetUrl);
    void QRCode.toDataURL(targetUrl, {
      width: 360,
      margin: 2,
      color: { dark: "#090909", light: "#F5F1E8" },
    }).then(setQrDataUrl);
  }, [pin]);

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
            particleCount: 110,
            spread: 80,
            origin: { y: 0.6 },
            colors: ["#F4A928", "#F3D49B", "#FFFFFF", "#D99A32"],
          });
        }
        prevStatusRef.current = next.status;
      }
    },
    [soundOn]
  );

  // Real-time SSE connection with automatic fallback fetch
  useEffect(() => {
    if (!hostSecret) return;
    let es: EventSource | null = null;
    let closed = false;

    const url = `/api/rooms/${pin}/stream?hostSecret=${encodeURIComponent(
      hostSecret
    )}`;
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

    // Initial immediate snapshot
    void fetch(`/api/rooms/${pin}/state`, {
      headers: { "x-host-secret": hostSecret },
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
  }, [pin, hostSecret, applyNewState]);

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
      if (!hostSecret) return;
      setBusy(true);
      try {
        const res = await fetch(`/api/rooms/${pin}/control`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ hostSecret, action, playerId }),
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
    [pin, hostSecret, applyNewState]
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

  // Also auto-reveal smoothly if ALL joined players have answered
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

  if (!hostSecret) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center gap-5">
        <BrandMark />
        <div className="max-w-md rounded-2xl bg-[#141414] border border-[#2E2B24] p-7 space-y-4">
          <h1 className="font-display text-2xl font-bold text-white">
            Host Authorization Missing
          </h1>
          <p className="text-sm text-[#A5A5A5]">
            Open the Host Stage from the launcher browser where you created room{" "}
            <span className="text-[#F4A928] font-semibold">{pin}</span>, or launch a fresh room.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F4A928] text-[#090909] font-display font-bold text-sm"
          >
            Back to Launchpad
          </Link>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <BrandMark />
        <p className="text-sm text-[#A5A5A5]">
          {error || "Connecting to live auditorium room..."}
        </p>
      </div>
    );
  }

  const q = state.currentQuestion;
  const podium = state.leaderboard.slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-[#090909] text-[#F5F1E8]">
      {/* Auditorium Header Control Bar */}
      <header className="border-b border-[#242019] bg-[#0D0D0D]/95 backdrop-blur px-5 sm:px-8 h-18 flex items-center justify-between gap-4">
        <BrandMark compact />

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#161616] border border-[#2E2B24]">
            <span className="text-[11px] uppercase tracking-[0.16em] text-[#A5A5A5]">
              PIN
            </span>
            <span className="font-display font-bold text-base tracking-[0.18em] text-[#F4A928]">
              {state.pin}
            </span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161616] border border-[#2E2B24] text-sm font-medium">
            <Users className="w-4 h-4 text-[#F4A928]" />
            <span>{state.playerCount}</span>
          </div>

          <button
            type="button"
            onClick={() => void sendControl("toggleMascot")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              state.showMascot
                ? "bg-[#F4A928]/15 border-[#F4A928] text-[#F4A928]"
                : "bg-[#161616] border-[#2E2B24] text-[#A5A5A5] hover:text-white"
            }`}
            title="Toggle post-reveal mascot visibility"
          >
            {state.showMascot ? "Mascot: ON" : "Mascot: OFF"}
          </button>

          <button
            type="button"
            onClick={() => void sendControl("toggleLock")}
            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
              state.locked
                ? "bg-[#E5534B]/15 border-[#E5534B] text-[#F07870]"
                : "bg-[#161616] border-[#2E2B24] text-[#A5A5A5] hover:text-white"
            }`}
            title={state.locked ? "Unlock room" : "Lock room"}
          >
            {state.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="p-2 rounded-lg bg-[#161616] border border-[#2E2B24] text-[#A5A5A5] hover:text-white cursor-pointer"
            title={soundOn ? "Mute chimes" : "Enable chimes"}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {error ? (
        <div className="bg-[#2B1212] border-b border-[#E5534B]/50 px-6 py-2 text-sm text-[#F07870] text-center">
          {error}
        </div>
      ) : null}

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 flex flex-col">
        {/* ================= STAGE 1: LOBBY ================= */}
        {state.status === "lobby" ? (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 rounded-2xl bg-[#141414] border border-[#2E2B24] p-7 text-center space-y-5 shadow-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F4A928]">
                Scan or Enter PIN to Join
              </p>
              <div className="inline-block p-3 rounded-2xl bg-[#F5F1E8] shadow-xl">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`QR code to join room ${state.pin}`}
                    className="w-56 h-56 sm:w-64 sm:h-64"
                  />
                ) : (
                  <div className="w-56 h-56 bg-[#E5DFD2] animate-pulse rounded-lg" />
                )}
              </div>

              <div className="bg-[#090909] border border-[#2E2B24] rounded-xl py-4 px-5">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#A5A5A5] mb-1">
                  Game PIN
                </p>
                <p className="font-display text-5xl sm:text-6xl font-bold tracking-[0.22em] text-[#F4A928]">
                  {state.pin}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyLink}
                className="w-full py-2.5 px-4 rounded-xl bg-[#1B1B1B] border border-[#2E2B24] hover:border-[#F4A928]/50 text-xs font-medium text-[#F5F1E8] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#F4A928]" />
                <span>{copied ? "Join Link Copied!" : joinUrl || "Copy Join URL"}</span>
              </button>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between h-full space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F4A928]">
                    {state.totalQuestions} Questions Ready
                  </span>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
                    {state.quizTitle}
                  </h1>
                </div>
                {state.showMascot ? (
                  <img
                    src="/brand/mascot.png"
                    alt="REIGNITE Mascot"
                    className="w-24 h-24 sm:w-28 sm:h-28 object-contain shrink-0 animate-float-slow"
                  />
                ) : null}
              </div>

              <div className="flex-1 rounded-2xl bg-[#141414] border border-[#2E2B24] p-6 min-h-[260px] flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#F4A928]" />
                    <span>
                      Lobby Roster ({state.playerCount}{" "}
                      {state.playerCount === 1 ? "player" : "players"})
                    </span>
                  </h2>
                  {state.locked ? (
                    <span className="text-xs font-semibold text-[#F07870] uppercase tracking-wider">
                      Room Locked
                    </span>
                  ) : (
                    <span className="text-xs text-[#A5A5A5]">
                      Click × on a name to moderate
                    </span>
                  )}
                </div>

                {state.players.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-[#77736C]">
                    <p className="font-editorial italic text-2xl text-[#F3D49B]">
                      Waiting for challengers to scan in...
                    </p>
                    <p className="text-sm mt-2">
                      Students can join from their seats using the QR code or Game PIN.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2.5 content-start overflow-y-auto max-h-[280px]">
                    {state.players.map((p) => (
                      <div
                        key={p.id}
                        className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1C1C] border border-[#322C22] text-sm font-medium text-[#F5F1E8]"
                      >
                        <span>{p.nickname}</span>
                        <button
                          type="button"
                          onClick={() => void sendControl("kickPlayer", p.id)}
                          className="text-[#77736C] hover:text-[#F07870] cursor-pointer"
                          title={`Remove ${p.nickname}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {state.sparks.length > 0 ? (
                  <div className="mt-4 pt-3 border-t border-[#242019] flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#77736C] mr-1">
                      Live Sparks:
                    </span>
                    {state.sparks.slice(0, 8).map((sp) => (
                      <span
                        key={sp.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1C170E] border border-[#3E321D] text-xs font-medium text-[#F3D49B] animate-pulse"
                      >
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
                  className="h-14 px-8 rounded-xl bg-[#F4A928] hover:bg-[#f7b747] disabled:opacity-50 text-[#090909] font-display font-bold text-lg inline-flex items-center gap-2.5 shadow-xl cursor-pointer"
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
          <div className="flex-1 flex flex-col justify-between gap-6">
            {/* Top Status Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="px-3.5 py-1.5 rounded-lg bg-[#161616] border border-[#2E2B24] font-display font-bold text-sm text-[#F4A928]">
                  Question {q.orderIndex + 1} / {q.totalQuestions}
                </span>
                {q.doublePoints ? (
                  <span className="px-3 py-1.5 rounded-lg bg-[#F4A928]/20 border border-[#F4A928] text-xs font-bold uppercase tracking-[0.16em] text-[#F4A928] inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    2× Double Points
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-4">
                <div className="px-4 py-1.5 rounded-lg bg-[#161616] border border-[#2E2B24] text-sm">
                  <span className="font-display font-bold text-white">
                    {state.answeredCount}
                  </span>{" "}
                  <span className="text-[#A5A5A5]">
                    / {state.playerCount} answered
                  </span>
                </div>

                {state.status === "question" ? (
                  <div
                    className={`w-16 h-16 rounded-2xl border-2 flex items-center justify-center font-display text-3xl font-bold ${
                      secondsLeft <= 5
                        ? "bg-[#2C1111] border-[#E5534B] text-[#F07870] animate-pulse"
                        : "bg-[#19150E] border-[#F4A928] text-[#F4A928]"
                    }`}
                  >
                    {secondsLeft}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Animated Timer Progress Bar */}
            {state.status === "question" ? (
              <div className="w-full h-2.5 rounded-full bg-[#181818] border border-[#2A261E] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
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
            ) : null}

            {/* Question Card */}
            <div className="rounded-2xl bg-[#141414] border border-[#2E2B24] p-7 sm:p-10 text-center shadow-2xl">
              <h2 className="font-display text-2xl sm:text-4xl lg:text-[40px] font-bold text-white leading-[1.2]">
                {q.prompt}
              </h2>
            </div>

            {/* Answer Distribution Chart (on Reveal) */}
            {state.status === "reveal" && state.optionCounts ? (
              <div className="rounded-2xl bg-[#121212] border border-[#26221B] p-5 sm:p-6 space-y-4">
                {state.fastestPlayer ? (
                  <div className="flex items-center justify-center">
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F4A928]/15 border border-[#F4A928]/45 text-xs sm:text-sm font-bold text-[#F4A928]">
                      <Zap className="w-4 h-4" />
                      Fastest Correct: {state.fastestPlayer.nickname} (
                      {(state.fastestPlayer.responseMs / 1000).toFixed(2)}s)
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
                        <span className="font-display text-lg font-bold text-white flex items-center gap-1">
                          {count}
                          {isRight ? (
                            <CheckCircle2 className="w-4 h-4 text-[#5ECE7B]" />
                          ) : null}
                        </span>
                        <div className="w-full max-w-[90px] bg-[#1A1A1A] rounded-t-lg h-24 flex items-end overflow-hidden border border-[#2A261E]">
                          <div
                            className={`w-full rounded-t-lg transition-all duration-500 ${st.barBg} ${
                              isRight ? "opacity-100" : "opacity-45"
                            }`}
                            style={{ height: `${count === 0 ? 4 : pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-[#A5A5A5]">
                          {st.symbol} {st.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {q.explanation ? (
                  <p className="mt-4 pt-4 border-t border-[#221F19] text-sm sm:text-base text-[#F3D49B] text-center max-w-3xl mx-auto">
                    {q.explanation}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Options Grid */}
            <div
              className={`grid gap-4 ${
                q.options.length === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2"
              }`}
            >
              {q.options.map((opt, idx) => {
                const st = OPTION_STYLES[idx % OPTION_STYLES.length];
                const isRevealed = state.status === "reveal";
                const isCorrect = idx === q.correctIndex;
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border-2 p-5 sm:p-6 flex items-center gap-4 transition-all ${
                      isRevealed
                        ? isCorrect
                          ? "bg-[#102617] border-[#34A853] shadow-[0_0_25px_rgba(52,168,83,0.22)]"
                          : "bg-[#111111] border-[#26231D] opacity-45"
                        : `${st.bg} ${st.border}`
                    }`}
                  >
                    <span
                      className={`w-11 h-11 rounded-xl shrink-0 font-display font-bold text-lg flex items-center justify-center ${st.badgeBg}`}
                    >
                      {st.symbol}
                    </span>
                    <span className="font-display text-lg sm:text-2xl font-bold text-white flex-1">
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
            <div className="flex items-center justify-end gap-3 pt-2">
              {state.status === "question" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void sendControl("reveal")}
                  className="h-12 px-6 rounded-xl bg-[#1D1D1D] border border-[#3C3528] hover:border-[#F4A928] text-white font-display font-bold text-sm cursor-pointer"
                >
                  Reveal Answer Now
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void sendControl("leaderboard")}
                  className="h-13 px-7 rounded-xl bg-[#F4A928] hover:bg-[#f7b747] text-[#090909] font-display font-bold text-base inline-flex items-center gap-2 cursor-pointer"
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
          <div className="flex-1 flex flex-col justify-between gap-6 max-w-4xl w-full mx-auto">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F4A928]">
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
                  className="w-20 h-20 object-contain"
                />
              ) : null}
            </div>

            <div className="space-y-3 flex-1">
              {state.leaderboard.slice(0, 10).map((entry) => {
                const topScore = Math.max(1, state.leaderboard[0]?.score ?? 1);
                const barPct = Math.max(4, Math.round((entry.score / topScore) * 100));
                return (
                  <div
                    key={entry.playerId}
                    className={`relative overflow-hidden rounded-xl px-5 py-3.5 border flex items-center justify-between gap-4 transition-all ${
                      entry.rank === 1
                        ? "bg-[#1F180B] border-[#F4A928]"
                        : entry.rank <= 3
                        ? "bg-[#161616] border-[#4A3D25]"
                        : "bg-[#121212] border-[#24211B]"
                    }`}
                  >
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 bg-[#F4A928]/[0.06] transition-all duration-500"
                      style={{ width: `${barPct}%` }}
                    />
                    <div className="relative z-10 flex items-center gap-3.5 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-lg font-display font-bold text-base flex items-center justify-center shrink-0 ${
                          entry.rank === 1
                            ? "bg-[#F4A928] text-[#090909]"
                            : entry.rank === 2
                            ? "bg-[#D4D4D4] text-[#090909]"
                            : entry.rank === 3
                            ? "bg-[#C27D38] text-[#090909]"
                            : "bg-[#202020] text-[#A5A5A5]"
                        }`}
                      >
                        {entry.rank}
                      </span>
                      <span className="font-display font-bold text-lg text-white truncate">
                        {entry.nickname}
                      </span>
                      {entry.rankDelta > 0 ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-[#34A853]/15 border border-[#34A853]/40 text-[11px] font-bold text-[#5ECE7B]">
                          <TrendingUp className="w-3 h-3" />+{entry.rankDelta}
                        </span>
                      ) : entry.rankDelta < 0 ? (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-[#E5534B]/10 border border-[#E5534B]/30 text-[11px] font-semibold text-[#F07870]">
                          <TrendingDown className="w-3 h-3" />
                          {entry.rankDelta}
                        </span>
                      ) : null}
                      {entry.streak >= 2 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F4A928]/15 border border-[#F4A928]/40 text-xs font-bold text-[#F4A928]">
                          <Flame className="w-3.5 h-3.5" />
                          {entry.streak}x
                        </span>
                      ) : null}
                    </div>

                    <div className="relative z-10 flex items-center gap-4 shrink-0">
                      {entry.lastDelta > 0 ? (
                        <span className="text-xs sm:text-sm font-semibold text-[#5ECE7B]">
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
                className="h-14 px-8 rounded-xl bg-[#F4A928] hover:bg-[#f7b747] text-[#090909] font-display font-bold text-lg inline-flex items-center gap-2 cursor-pointer"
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
          <div className="flex-1 flex flex-col items-center justify-between gap-8 py-4">
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#F4A928]">
                Official Results · {state.quizTitle}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold text-white">
                REIGNITE Champions Podium
              </h1>
            </div>

            <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
              <div className={`${state.showMascot ? "md:col-span-9" : "md:col-span-12"} grid grid-cols-3 gap-4 items-end`}>
                {/* 2nd Place */}
                <div className="flex flex-col items-center">
                  {podium[1] ? (
                    <>
                      <p className="font-display font-bold text-lg text-white text-center truncate max-w-full mb-1">
                        {podium[1].nickname}
                      </p>
                      <p className="text-sm text-[#A5A5A5] mb-3 tabular-nums">
                        {podium[1].score.toLocaleString()} pts
                      </p>
                    </>
                  ) : null}
                  <div className="w-full h-36 rounded-t-2xl bg-[#1A1A1A] border border-[#3B3B3B] flex flex-col items-center justify-center">
                    <span className="font-display text-4xl font-bold text-[#D4D4D4]">
                      2nd
                    </span>
                  </div>
                </div>

                {/* 1st Place */}
                <div className="flex flex-col items-center">
                  {podium[0] ? (
                    <>
                      <Award className="w-9 h-9 text-[#F4A928] mb-1" />
                      <p className="font-display font-bold text-2xl text-[#F4A928] text-center truncate max-w-full mb-1">
                        {podium[0].nickname}
                      </p>
                      <p className="text-base font-semibold text-white mb-3 tabular-nums">
                        {podium[0].score.toLocaleString()} pts
                      </p>
                    </>
                  ) : null}
                  <div className="w-full h-52 rounded-t-2xl bg-gradient-to-b from-[#2A1F0D] to-[#14110A] border-2 border-[#F4A928] flex flex-col items-center justify-center shadow-[0_0_40px_rgba(244,169,40,0.2)]">
                    <span className="font-display text-5xl font-bold text-[#F4A928]">
                      1st
                    </span>
                  </div>
                </div>

                {/* 3rd Place */}
                <div className="flex flex-col items-center">
                  {podium[2] ? (
                    <>
                      <p className="font-display font-bold text-lg text-white text-center truncate max-w-full mb-1">
                        {podium[2].nickname}
                      </p>
                      <p className="text-sm text-[#A5A5A5] mb-3 tabular-nums">
                        {podium[2].score.toLocaleString()} pts
                      </p>
                    </>
                  ) : null}
                  <div className="w-full h-28 rounded-t-2xl bg-[#171310] border border-[#5D4326] flex flex-col items-center justify-center">
                    <span className="font-display text-3xl font-bold text-[#C27D38]">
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
                    className="w-44 h-44 object-contain animate-float-slow"
                  />
                </div>
              ) : null}
            </div>

            {/* Rest of Top 10 */}
            {state.leaderboard.length > 3 ? (
              <div className="w-full max-w-3xl rounded-2xl bg-[#141414] border border-[#2E2B24] p-5 space-y-2">
                {state.leaderboard.slice(3, 10).map((entry) => (
                  <div
                    key={entry.playerId}
                    className="flex items-center justify-between text-sm py-1.5 border-b border-[#221F19] last:border-none"
                  >
                    <span className="text-[#F5F1E8]">
                      <strong className="text-[#F4A928] mr-3">#{entry.rank}</strong>
                      {entry.nickname}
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
                className="h-12 px-5 rounded-xl bg-[#161616] border border-[#2E2B24] hover:border-[#F4A928] text-white font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#F4A928]" />
                <span>Download Results CSV</span>
              </button>
              <Link
                href="/"
                className="h-12 px-6 rounded-xl bg-[#F4A928] hover:bg-[#f7b747] text-[#090909] font-display font-bold text-sm inline-flex items-center gap-2"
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

