import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureDatabase, getSql } from "@/lib/db";
import type { QuestionType, QuizQuestion } from "@/lib/types";

export async function GET() {
  try {
    await ensureDatabase();
    const sql = getSql();
    const rows = await sql`
      SELECT
        qz.id, qz.title, qz.description, qz.category, qz.is_default, qz.updated_at,
        COUNT(q.id)::int AS question_count
      FROM quizzes qz
      LEFT JOIN questions q ON q.quiz_id = qz.id
      GROUP BY qz.id
      ORDER BY qz.is_default DESC, qz.updated_at DESC
    `;

    return NextResponse.json({
      quizzes: rows.map((r) => ({
        id: String(r.id),
        title: String(r.title),
        description: String(r.description ?? ""),
        category: String(r.category ?? "General"),
        isDefault: Boolean(r.is_default),
        questionCount: Number(r.question_count ?? 0),
        updatedAt: new Date(String(r.updated_at)).toISOString(),
      })),
    });
  } catch (err) {
    console.error("GET /api/quizzes error:", err);
    return NextResponse.json(
      { error: "Failed to load quizzes." },
      { status: 500 }
    );
  }
}

interface IncomingQuestion {
  prompt: string;
  questionType?: QuestionType;
  options: string[];
  correctIndex: number;
  timeLimitSec?: number;
  points?: number;
  doublePoints?: boolean;
  explanation?: string;
}

export async function POST(req: Request) {
  try {
    await ensureDatabase();
    const body = (await req.json()) as {
      title?: string;
      description?: string;
      category?: string;
      questions?: IncomingQuestion[];
    };

    const title = (body.title ?? "").trim();
    if (!title) {
      return NextResponse.json(
        { error: "Quiz title is required." },
        { status: 400 }
      );
    }

    const questions = Array.isArray(body.questions) ? body.questions : [];
    if (questions.length === 0) {
      return NextResponse.json(
        { error: "At least one question is required." },
        { status: 400 }
      );
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.prompt?.trim()) {
        return NextResponse.json(
          { error: `Question ${i + 1} needs a prompt.` },
          { status: 400 }
        );
      }
      if (!Array.isArray(q.options) || q.options.length < 2) {
        return NextResponse.json(
          { error: `Question ${i + 1} needs at least 2 options.` },
          { status: 400 }
        );
      }
      if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        return NextResponse.json(
          { error: `Question ${i + 1} has invalid correct option index.` },
          { status: 400 }
        );
      }
    }

    const sql = getSql();
    const id = `quiz-${crypto.randomBytes(5).toString("hex")}`;
    await sql`
      INSERT INTO quizzes (id, title, description, category, is_default)
      VALUES (
        ${id},
        ${title},
        ${(body.description ?? "").trim()},
        ${(body.category ?? "Custom").trim() || "Custom"},
        FALSE
      )
    `;

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const qType: QuestionType =
        q.questionType === "tf" || q.options.length === 2 ? "tf" : "mcq";
      const cleanOpts = q.options.map((o) => String(o).trim() || "Option");
      const qId = `${id}-q${i}-${crypto.randomBytes(3).toString("hex")}`;
      await sql`
        INSERT INTO questions (
          id, quiz_id, order_idx, prompt, question_type,
          options_json, correct_index, time_limit_sec, points,
          double_points, explanation
        )
        VALUES (
          ${qId}, ${id}, ${i}, ${q.prompt.trim()}, ${qType},
          ${JSON.stringify(cleanOpts)}::jsonb,
          ${Number(q.correctIndex)},
          ${Math.min(120, Math.max(5, Number(q.timeLimitSec ?? 20)))},
          ${Number(q.points ?? 1000)},
          ${Boolean(q.doublePoints)},
          ${(q.explanation ?? "").trim()}
        )
      `;
    }

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    console.error("POST /api/quizzes error:", err);
    return NextResponse.json(
      { error: "Failed to create quiz." },
      { status: 500 }
    );
  }
}

