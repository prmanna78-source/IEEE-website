"use client";

import { QuizBannerSlot } from "./QuizBannerSlot";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Clock,
  Download,
  FileSpreadsheet,
  LogOut,
  Play,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { StageBackdrop } from "./StageBackdrop";
import { OPTION_STYLES } from "@/lib/options-theme";
import {
  downloadKahootTemplateXlsx,
  parseQuizSpreadsheet,
} from "@/lib/xlsx-quiz";
import type { QuestionType, QuizDetail, QuizQuestion } from "@/lib/types";

function blankMcq(orderIndex: number): QuizQuestion {
  return {
    orderIndex,
    prompt: "",
    questionType: "mcq",
    options: ["", "", "", ""],
    correctIndex: 0,
    timeLimitSec: 20,
    points: 1000,
    doublePoints: false,
    explanation: "",
  };
}

export function QuizBuilder({
  hostEmail,
  onLogout,
}: {
  hostEmail?: string | null;
  onLogout?: () => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const highlightImport = searchParams.get("import") === "1";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("IEEE CS GITAM");
  const [bannerUrl, setBannerUrl] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([blankMcq(0)]);
  const [appendOnImport, setAppendOnImport] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!editId) return;
    setLoading(true);
    void fetch(`/api/quizzes/${encodeURIComponent(editId)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d: { quiz?: QuizDetail; error?: string }) => {
        if (d.quiz) {
          setTitle(d.quiz.title);
          setDescription(d.quiz.description);
          setCategory(d.quiz.category);
          setBannerUrl(d.quiz.bannerUrl || "");
          setQuestions(
            d.quiz.questions.length > 0 ? d.quiz.questions : [blankMcq(0)]
          );
        } else {
          setErrorMsg(d.error || "Quiz not found.");
        }
      })
      .catch(() => setErrorMsg("Failed to load quiz."))
      .finally(() => setLoading(false));
  }, [editId]);

  function updateQuestion(idx: number, patch: Partial<QuizQuestion>) {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    );
  }

  function switchType(idx: number, qType: QuestionType) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== idx) return q;
        if (qType === "tf") {
          return {
            ...q,
            questionType: "tf",
            options: ["True", "False"],
            correctIndex: q.correctIndex <= 1 ? q.correctIndex : 0,
          };
        }
        return {
          ...q,
          questionType: "mcq",
          options:
            q.options.length === 4
              ? q.options
              : [q.options[0] || "", q.options[1] || "", "", ""],
        };
      })
    );
  }

  function moveQuestion(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next.map((q, i) => ({ ...q, orderIndex: i }));
    });
  }

  function removeQuestion(idx: number) {
    if (questions.length <= 1) return;
    setQuestions((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((q, i) => ({ ...q, orderIndex: i }))
    );
  }

  async function importSpreadsheetFile(file: File) {
    setErrorMsg("");
    setStatusMsg("");
    setImportWarnings([]);

    try {
      const buf = await file.arrayBuffer();
      const parsed = await parseQuizSpreadsheet(buf);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.(xlsx|xls|csv)$/i, ""));
      }

      if (appendOnImport) {
        const hasRealExisting = questions.some((q) => q.prompt.trim().length > 0);
        const base = hasRealExisting ? questions : [];
        const merged = [...base, ...parsed.questions].map((q, i) => ({
          ...q,
          orderIndex: i,
        }));
        setQuestions(merged);
      } else {
        setQuestions(parsed.questions);
      }

      setImportWarnings(parsed.warnings);
      setStatusMsg(
        `Imported ${parsed.questions.length} questions from ${file.name} (${parsed.detectedFormat}).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to parse spreadsheet file."
      );
    }
  }

  async function handleImportSpreadsheet(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await importSpreadsheetFile(file);
  }

  async function handleDropSpreadsheet(e: React.DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      setErrorMsg("Drop a valid .xlsx, .xls, or .csv quiz spreadsheet.");
      return;
    }
    await importSpreadsheetFile(file);
  }

  function handleExportJson() {
    const payload = { title, description, category, questions };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "reignite-quiz")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<QuizDetail>;
        if (parsed.title) setTitle(parsed.title);
        if (parsed.description) setDescription(parsed.description);
        if (parsed.category) setCategory(parsed.category);
        if (typeof parsed.bannerUrl === "string") {
          setBannerUrl(parsed.bannerUrl);
        }
        if (Array.isArray(parsed.questions) && parsed.questions.length > 0) {
          setQuestions(
            parsed.questions.map((q, i) => ({
              orderIndex: i,
              prompt: String(q.prompt ?? ""),
              questionType: q.questionType === "tf" ? "tf" : "mcq",
              options: Array.isArray(q.options) ? q.options : ["", "", "", ""],
              correctIndex: Number(q.correctIndex ?? 0),
              timeLimitSec: Number(q.timeLimitSec ?? 20),
              points: Number(q.points ?? 1000),
              doublePoints: Boolean(q.doublePoints),
              explanation: String(q.explanation ?? ""),
            }))
          );
        }
        setImportWarnings([]);
        setStatusMsg("Imported JSON quiz cleanly.");
        setErrorMsg("");
      } catch {
        setErrorMsg("Invalid JSON file format.");
      }
    };
    reader.readAsText(file);
  }

  async function saveQuiz(andLaunch = false) {
    setSaving(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const endpoint = editId
        ? `/api/quizzes/${encodeURIComponent(editId)}`
        : "/api/quizzes";
      const method = editId ? "PUT" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          bannerUrl,
          questions,
        }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not save quiz.");
      }
      const savedId = editId || data.id;
      if (andLaunch && savedId) {
        const roomRes = await fetch("/api/rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quizId: savedId, showMascot: false }),
        });
        const roomData = (await roomRes.json()) as {
          pin?: string;
          hostSecret?: string;
          error?: string;
        };
        if (!roomRes.ok || !roomData.pin || !roomData.hostSecret) {
          throw new Error(
            roomData.error || "Saved quiz, but failed to launch room."
          );
        }
        sessionStorage.setItem(
          `reignite_host_${roomData.pin}`,
          roomData.hostSecret
        );
        router.push(`/host/${roomData.pin}`);
        return;
      }

      setStatusMsg("Quiz saved to Neon database!");
      if (!editId && savedId) {
        router.replace(`/builder?id=${encodeURIComponent(savedId)}`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save quiz.");
    } finally {
      setSaving(false);
    }
  }

  const totalSec = questions.reduce((acc, q) => acc + (q.timeLimitSec || 20), 0);
  const estMinutes = Math.max(1, Math.ceil(totalSec / 60));

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090909] text-[#A5A5A5]">
        Loading quiz studio...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#070606] text-[#F5F1E8] relative overflow-hidden">
      <StageBackdrop compact />

      <header className="relative z-20 border-b border-[#F4A928]/15 bg-[#090807]/80 backdrop-blur-2xl sticky top-0 px-4 sm:px-8 h-18 flex items-center justify-between gap-3">
        <BrandMark compact />

        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#151310] border border-[#2C261D] text-xs text-[#A5A5A5] mr-1">
            <span className="font-bold text-white tabular-nums">{questions.length}</span>
            <span>questions</span>
            <span className="text-[#3E3526]">·</span>
            <Clock className="w-3.5 h-3.5 text-[#F4A928]" />
            <span className="tabular-nums">~{estMinutes}m</span>
          </div>

          <label className="px-3 py-2 rounded-xl bg-[#151310] border border-[#2E2B24] hover:border-[#F4A928]/70 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-[#F4A928]" />
            <span className="hidden md:inline">JSON</span>
            <input
              type="file"
              accept="application/json"
              onChange={handleImportJson}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3 py-2 rounded-xl bg-[#151310] border border-[#2E2B24] hover:border-[#F4A928]/70 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#F4A928]" />
            <span className="hidden md:inline">Export</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveQuiz(false)}
            className="px-4 py-2 rounded-xl bg-[#191713] border border-[#3B3325] hover:border-[#F4A928] text-xs sm:text-sm font-display font-bold text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Save className="w-4 h-4 text-[#F4A928]" />
            <span>{saving ? "Saving..." : "Save"}</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveQuiz(true)}
            className="btn-shimmer px-4 sm:px-5 py-2 rounded-xl bg-gradient-to-r from-[#F4A928] to-[#E59D22] text-xs sm:text-sm font-display font-bold text-[#090909] inline-flex items-center gap-1.5 cursor-pointer shadow-[0_8px_24px_-8px_rgba(244,169,40,0.65)]"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Save &amp; Host</span>
          </button>
          {hostEmail ? (
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                onLogout?.();
                router.refresh();
              }}
              className="p-2 rounded-xl bg-[#151310] border border-[#2E2B24] hover:border-[#E5534B]/70 text-[#A5A5A5] hover:text-[#F07870] transition-colors cursor-pointer"
              title={`Sign out (${hostEmail})`}
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </header>

      <main className="relative z-10 max-w-4xl w-full mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#F4A928]">
                REIGNITE Quiz Studio
              </p>
              {hostEmail ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5ECE7B]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{hostEmail}</span>
                </span>
              ) : null}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
              {editId ? "Edit Quiz Deck" : "Create New Live Quiz"}
            </h1>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#141310] border border-[#2C261D] hover:border-[#F4A928]/60 text-xs font-medium text-[#A5A5A5] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Launchpad</span>
          </Link>
        </div>

        {/* Kahoot-Compatible Excel (.XLSX) Drag & Drop Import Zone */}
        <section
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => void handleDropSpreadsheet(e)}
          className={`rounded-3xl surface-gold-card border-2 border-dashed p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition-all ${
            dragActive
              ? "border-[#F4A928] ring-2 ring-[#F4A928]/40 bg-[#2A2010]/75 scale-[1.005]"
              : highlightImport
              ? "border-[#F4A928] ring-1 ring-[#F4A928]/35"
              : "border-[#6E501C]/80 hover:border-[#F4A928]/80"
          }`}
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#F4A928]">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Kahoot-Compatible Excel Import · Drag &amp; Drop</span>
            </div>
            <p className="text-sm text-[#F5F1E8] leading-relaxed">
              Drop or upload any <code className="text-[#F4A928]">.xlsx</code>,{" "}
              <code className="text-[#F4A928]">.xls</code>, or{" "}
              <code className="text-[#F4A928]">.csv</code> quiz sheet—supports official Kahoot templates and flat columns.
            </p>
            <label className="inline-flex items-center gap-2 text-xs text-[#A5A5A5] cursor-pointer pt-1 select-none">
              <input
                type="checkbox"
                checked={appendOnImport}
                onChange={(e) => setAppendOnImport(e.target.checked)}
                className="accent-[#F4A928]"
              />
              <span>Append to existing questions instead of replacing</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void downloadKahootTemplateXlsx()}
              className="h-11 px-4 rounded-xl bg-[#161410] border border-[#3B3325] hover:border-[#F4A928] text-xs font-semibold text-[#F3D49B] inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .XLSX Template</span>
            </button>
            <label className="btn-shimmer h-11 px-4 rounded-xl bg-gradient-to-r from-[#F4A928] to-[#E59D22] text-xs font-display font-bold text-[#090909] inline-flex items-center gap-2 cursor-pointer shadow-[0_8px_24px_-8px_rgba(244,169,40,0.6)]">
              <Upload className="w-3.5 h-3.5" />
              <span>Import .XLSX / .CSV</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => void handleImportSpreadsheet(e)}
                className="hidden"
              />
            </label>
          </div>
        </section>

        {statusMsg ? (
          <div className="animate-pop-in rounded-2xl bg-[#0F2415] border border-[#34A853] px-4 py-3 text-sm font-medium text-[#5ECE7B]">
            {statusMsg}
          </div>
        ) : null}
        {importWarnings.length > 0 ? (
          <div className="animate-pop-in rounded-2xl bg-[#221909] border border-[#F4A928]/60 px-4 py-3 text-xs text-[#F3D49B] space-y-1">
            <div className="font-bold flex items-center gap-1.5 text-[#F4A928]">
              <AlertTriangle className="w-4 h-4" />
              <span>Import Notes</span>
            </div>
            {importWarnings.map((w, i) => (
              <p key={i}>• {w}</p>
            ))}
          </div>
        ) : null}
        {errorMsg ? (
          <div className="animate-pop-in rounded-2xl bg-[#2B1212] border border-[#E5534B] px-4 py-3 text-sm font-medium text-[#F07870]">
            {errorMsg}
          </div>
        ) : null}

        {/* Quiz Metadata Card */}
        <section className="rounded-3xl surface-glass border border-[#2E2B24] p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#A5A5A5] mb-1.5">
                Quiz Title
              </label>
              <input
                type="text"
                placeholder="e.g. 404: Brain Not Found — Round 1"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-[#090909] border border-[#332E25] focus:border-[#F4A928] focus:outline-none text-white font-display font-bold transition-colors"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#A5A5A5] mb-1.5">
                Category Tag
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-[#090909] border border-[#332E25] focus:border-[#F4A928] focus:outline-none text-white text-sm transition-colors"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#A5A5A5] mb-1.5">
              Description
            </label>
            <input
              type="text"
              placeholder="Short summary shown in the host launcher"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full h-11 px-4 rounded-xl bg-[#090909] border border-[#332E25] focus:border-[#F4A928] focus:outline-none text-sm text-[#F5F1E8] transition-colors"
            />
          </div>

          <div className="pt-1 border-t border-white/10">
            <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#A5A5A5] mb-2">
              Event Banner (Optional)
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <QuizBannerSlot
                quizTitle={title || "Quiz event"}
                bannerUrl={bannerUrl}
                active={Boolean(bannerUrl)}
                editable
                size="studio"
                onBannerSaved={(nextUrl) => {
                  setBannerUrl(nextUrl);
                  setErrorMsg("");
                  setStatusMsg(
                    nextUrl
                      ? "Event banner ready — click Save Quiz to publish it."
                      : "Event banner removed — save quiz to apply."
                  );
                }}
                onError={(msg) => {
                  if (msg) setErrorMsg(msg);
                }}
              />
              <div className="space-y-1.5 text-xs text-[#A5A5A5]">
                <p className="text-[#EAE2D3] font-medium">
                  Shown on Quiz Cards in Host Console & Participant Lineup
                </p>
                <p>
                  Tap the preview card to upload or swap any poster image (PNG,
                  JPG, WebP). Automatically optimized for phones & laptops.
                </p>
                {bannerUrl ? (
                  <button
                    type="button"
                    onClick={() => {
                      setBannerUrl("");
                      setStatusMsg("Event banner cleared — save quiz to apply.");
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#2A1515] hover:bg-[#3A1C1C] border border-[#E5534B]/40 text-[#F07870] font-semibold transition-colors cursor-pointer"
                  >
                    Remove Banner
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {/* Questions List */}
        <section className="space-y-5">
          {questions.map((q, idx) => (
            <div
              key={idx}
              className="rounded-3xl surface-glass border border-[#2E2B24] hover:border-[#413829] p-6 space-y-4 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-xl bg-[#F4A928]/15 border border-[#F4A928]/45 font-display font-bold text-xs text-[#F4A928]">
                    Q{idx + 1}
                  </span>
                  <div className="inline-flex rounded-xl bg-[#090909] border border-[#2E2B24] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => switchType(idx, "mcq")}
                      className={`px-3 py-1 rounded-lg cursor-pointer transition-colors ${
                        q.questionType === "mcq"
                          ? "bg-[#F4A928] text-[#090909] font-bold"
                          : "text-[#A5A5A5] hover:text-white"
                      }`}
                    >
                      4-Choice MCQ
                    </button>
                    <button
                      type="button"
                      onClick={() => switchType(idx, "tf")}
                      className={`px-3 py-1 rounded-lg cursor-pointer transition-colors ${
                        q.questionType === "tf"
                          ? "bg-[#F4A928] text-[#090909] font-bold"
                          : "text-[#A5A5A5] hover:text-white"
                      }`}
                    >
                      True / False
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={q.timeLimitSec}
                    onChange={(e) =>
                      updateQuestion(idx, {
                        timeLimitSec: Number(e.target.value),
                      })
                    }
                    className="h-8 px-2.5 rounded-xl bg-[#090909] border border-[#2E2B24] text-xs font-medium text-white cursor-pointer"
                  >
                    {[10, 15, 20, 30, 45, 60].map((s) => (
                      <option key={s} value={s}>
                        {s}s timer
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      updateQuestion(idx, { doublePoints: !q.doublePoints })
                    }
                    className={`h-8 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-all ${
                      q.doublePoints
                        ? "bg-[#F4A928]/20 border-[#F4A928] text-[#F4A928] shadow-[0_0_14px_-4px_rgba(244,169,40,0.6)]"
                        : "bg-[#090909] border-[#2E2B24] text-[#A5A5A5] hover:text-white"
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    2×
                  </button>

                  <button
                    type="button"
                    onClick={() => moveQuestion(idx, -1)}
                    className="p-1.5 rounded-xl bg-[#090909] border border-[#2E2B24] text-[#A5A5A5] hover:text-white cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveQuestion(idx, 1)}
                    className="p-1.5 rounded-xl bg-[#090909] border border-[#2E2B24] text-[#A5A5A5] hover:text-white cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeQuestion(idx)}
                    disabled={questions.length <= 1}
                    className="p-1.5 rounded-xl bg-[#090909] border border-[#2E2B24] text-[#A5A5A5] hover:text-[#F07870] disabled:opacity-40 cursor-pointer"
                    title="Delete Question"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                placeholder="Type your question prompt here..."
                value={q.prompt}
                onChange={(e) => updateQuestion(idx, { prompt: e.target.value })}
                className="w-full h-12 px-4 rounded-2xl bg-[#090909] border border-[#332E25] focus:border-[#F4A928] focus:outline-none font-display font-bold text-base text-white transition-colors"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {q.options.map((opt, oIdx) => {
                  const isCorrect = q.correctIndex === oIdx;
                  const st = OPTION_STYLES[oIdx % OPTION_STYLES.length];
                  return (
                    <div
                      key={oIdx}
                      className={`flex items-center gap-2.5 p-2.5 rounded-2xl border transition-all ${
                        isCorrect
                          ? "bg-[#102416] border-[#34A853] shadow-[0_0_20px_-8px_rgba(52,168,83,0.5)]"
                          : "bg-[#0B0A09] border-[#2A261E] focus-within:border-[#4D4230]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => updateQuestion(idx, { correctIndex: oIdx })}
                        className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center border cursor-pointer transition-colors ${
                          isCorrect
                            ? "bg-[#34A853] border-[#34A853] text-[#090909]"
                            : "bg-[#171613] border-[#383329] text-transparent hover:border-[#34A853]"
                        }`}
                        title="Mark as correct answer"
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </button>

                      <span
                        className={`w-6 h-6 rounded-lg shrink-0 font-display font-bold text-[11px] flex items-center justify-center ${st.badgeBg}`}
                      >
                        {st.symbol}
                      </span>

                      <input
                        type="text"
                        placeholder={`Option ${oIdx + 1}`}
                        value={opt}
                        readOnly={q.questionType === "tf"}
                        onChange={(e) => {
                          const nextOpts = [...q.options];
                          nextOpts[oIdx] = e.target.value;
                          updateQuestion(idx, { options: nextOpts });
                        }}
                        className="flex-1 min-w-0 bg-transparent text-sm text-white focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>

              <input
                type="text"
                placeholder="Optional reveal explanation shown after answers close..."
                value={q.explanation}
                onChange={(e) =>
                  updateQuestion(idx, { explanation: e.target.value })
                }
                className="w-full h-10 px-4 rounded-xl bg-[#0D0C0A] border border-[#242019] focus:border-[#F4A928]/60 focus:outline-none text-xs text-[#F3D49B] transition-colors"
              />
            </div>
          ))}

          <button
            type="button"
            onClick={() =>
              setQuestions((prev) => [...prev, blankMcq(prev.length)])
            }
            className="w-full h-14 rounded-2xl border-2 border-dashed border-[#3B3325] hover:border-[#F4A928] hover:bg-[#16130D] text-sm font-display font-bold text-[#F4A928] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Question</span>
          </button>
        </section>
      </main>
    </div>
  );
}
