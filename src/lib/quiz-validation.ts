import type { QuestionType } from "./types";

export interface IncomingQuestion {
  prompt: string;
  questionType?: QuestionType;
  options: string[];
  correctIndex: number;
  timeLimitSec?: number;
  points?: number;
  doublePoints?: boolean;
  explanation?: string;
}

export interface NormalizedQuestion {
  orderIndex: number;
  prompt: string;
  questionType: QuestionType;
  options: string[];
  correctIndex: number;
  timeLimitSec: number;
  points: number;
  doublePoints: boolean;
  explanation: string;
}

/** Strips NUL bytes rejected by PostgreSQL UTF-8 text/jsonb columns. */
export function cleanPgText(value: unknown): string {
  return String(value ?? "").replace(/\u0000/g, "").trim();
}

/** Validates and normalizes incoming quiz questions before database writes. */
export function normalizeIncomingQuestions(
  rawQuestions: unknown
): { ok: true; questions: NormalizedQuestion[] } | { ok: false; error: string } {
  const list = Array.isArray(rawQuestions) ? (rawQuestions as IncomingQuestion[]) : [];
  if (list.length === 0) {
    return { ok: false, error: "At least one question is required." };
  }

  const normalized: NormalizedQuestion[] = [];
  for (let i = 0; i < list.length; i++) {
    const q = list[i] ?? ({} as IncomingQuestion);
    const prompt = cleanPgText(q.prompt);
    if (!prompt) {
      return { ok: false, error: `Question ${i + 1} needs a prompt.` };
    }
    if (!Array.isArray(q.options) || q.options.length < 2) {
      return { ok: false, error: `Question ${i + 1} needs at least 2 options.` };
    }
    const cleanOpts = q.options.map((o) => cleanPgText(o) || "Option");
    const cIdx = Number(q.correctIndex);
    if (!Number.isInteger(cIdx) || cIdx < 0 || cIdx >= cleanOpts.length) {
      return { ok: false, error: `Question ${i + 1} has invalid correct option index.` };
    }

    const rawTime = Number(q.timeLimitSec);
    const timeLimitSec = Number.isFinite(rawTime)
      ? Math.min(120, Math.max(5, Math.round(rawTime)))
      : 20;

    const rawPoints = Number(q.points);
    const points = Number.isFinite(rawPoints)
      ? Math.max(100, Math.round(rawPoints))
      : 1000;

    const questionType: QuestionType =
      q.questionType === "tf" || cleanOpts.length === 2 ? "tf" : "mcq";

    normalized.push({
      orderIndex: i,
      prompt,
      questionType,
      options: cleanOpts,
      correctIndex: cIdx,
      timeLimitSec,
      points,
      doublePoints: Boolean(q.doublePoints),
      explanation: cleanPgText(q.explanation),
    });
  }

  return { ok: true, questions: normalized };
}

