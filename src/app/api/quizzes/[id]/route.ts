import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureDatabase, getSql } from "@/lib/db";
import type { QuestionType } from "@/lib/types";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabase();
    const { id } = await ctx.params;
    const sql = getSql();

    const qzRows = await sql`
      SELECT id, title, description, category, is_default, updated_at
      FROM quizzes
      WHERE id = ${id}
    `;
    if (qzRows.length === 0) {
      return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    }
    const qz = qzRows[0];
    const qRows = await sql`
      SELECT
        id, order_idx, prompt, question_type, options_json,
        correct_index, time_limit_sec, points, double_points, explanation
      FROM questions
      WHERE quiz_id = ${id}
      ORDER BY order_idx ASC
    `;

    return NextResponse.json({
      quiz: {
        id: String(qz.id),
        title: String(qz.title),
        description: String(qz.description ?? ""),
        category: String(qz.category ?? "General"),
        isDefault: Boolean(qz.is_default),
        questionCount: qRows.length,
        updatedAt: new Date(String(qz.updated_at)).toISOString(),
        questions: qRows.map((q) => ({
          id: String(q.id),
          orderIndex: Number(q.order_idx),
          prompt: String(q.prompt),
          questionType: q.question_type as QuestionType,
          options: Array.isArray(q.options_json)
            ? (q.options_json as string[])
            : (JSON.parse(String(q.options_json)) as string[]),
          correctIndex: Number(q.correct_index),
          timeLimitSec: Number(q.time_limit_sec),
          points: Number(q.points),
          doublePoints: Boolean(q.double_points),
          explanation: String(q.explanation ?? ""),
        })),
      },
    });
  } catch (err) {
    console.error("GET /api/quizzes/[id] error:", err);
    return NextResponse.json({ error: "Failed to load quiz." }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabase();
    const { id } = await ctx.params;
    const body = (await req.json()) as {
      title?: string;
      description?: string;
      category?: string;
      questions?: {
        prompt: string;
        questionType?: QuestionType;
        options: string[];
        correctIndex: number;
        timeLimitSec?: number;
        points?: number;
        doublePoints?: boolean;
        explanation?: string;
      }[];
    };

    const sql = getSql();
    const exists = await sql`SELECT id FROM quizzes WHERE id = ${id}`;
    if (exists.length === 0) {
      return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
    }

    const title = (body.title ?? "").trim();
    const questions = Array.isArray(body.questions) ? body.questions : [];
    if (!title || questions.length === 0) {
      return NextResponse.json(
        { error: "Title and at least 1 question are required." },
        { status: 400 }
      );
    }

    await sql`
      UPDATE quizzes
      SET
        title = ${title},
        description = ${(body.description ?? "").trim()},
        category = ${(body.category ?? "General").trim() || "General"},
        updated_at = NOW()
      WHERE id = ${id}
    `;

    await sql`DELETE FROM questions WHERE quiz_id = ${id}`;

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

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("PUT /api/quizzes/[id] error:", err);
    return NextResponse.json({ error: "Failed to update quiz." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabase();
    const { id } = await ctx.params;
    const sql = getSql();
    await sql`DELETE FROM quizzes WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/quizzes/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete quiz." }, { status: 500 });
  }
}

