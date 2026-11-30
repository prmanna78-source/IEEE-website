import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getHostSession } from "@/lib/auth";
import { ensureDatabase, getSql } from "@/lib/db";
import {
  cleanPgText,
  normalizeIncomingQuestions,
  sanitizeBannerUrl,
} from "@/lib/quiz-validation";

export async function GET() {
  try {
    await ensureDatabase();
    const sql = getSql();
    const rows = await sql`
      SELECT
        qz.id, qz.title, qz.description, qz.category, qz.banner_url, qz.is_default, qz.updated_at,
        COUNT(DISTINCT q.id)::int AS question_count,
        EXISTS (
          SELECT 1 FROM rooms rm
          WHERE rm.quiz_id = qz.id
            AND rm.status <> 'finished'
            AND rm.updated_at > NOW() - INTERVAL '90 minutes'
        ) AS is_live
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
        bannerUrl: String(r.banner_url ?? ""),
        isDefault: Boolean(r.is_default),
        questionCount: Number(r.question_count ?? 0),
        updatedAt: new Date(String(r.updated_at)).toISOString(),
        isLive: Boolean(r.is_live),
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

export async function POST(req: Request) {
  let createdQuizId: string | null = null;
  try {
    const session = await getHostSession();
    if (!session) {
      return NextResponse.json(
        { error: "Organiser login required to create or save quizzes." },
        { status: 401 }
      );
    }

    await ensureDatabase();
    const body = (await req.json()) as {
      title?: string;
      description?: string;
      category?: string;
      bannerUrl?: unknown;
      questions?: unknown;
    };

    const title = cleanPgText(body.title);
    if (!title) {
      return NextResponse.json(
        { error: "Quiz title is required." },
        { status: 400 }
      );
    }

    const rawBanner =
      typeof body.bannerUrl === "string" ? body.bannerUrl.trim() : "";
    const bannerUrl = sanitizeBannerUrl(body.bannerUrl);
    if (rawBanner.length > 0 && !bannerUrl) {
      return NextResponse.json(
        {
          error:
            "Unsupported or oversized banner image. Upload PNG/JPG/WebP/GIF or use an https:// image URL.",
        },
        { status: 400 }
      );
    }

    const validated = normalizeIncomingQuestions(body.questions);
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }
    const questions = validated.questions;

    const sql = getSql();
    const id = `quiz-${crypto.randomBytes(5).toString("hex")}`;
    await sql`
      INSERT INTO quizzes (id, title, description, category, banner_url, is_default)
      VALUES (
        ${id},
        ${title},
        ${cleanPgText(body.description)},
        ${cleanPgText(body.category) || "Custom"},
        ${bannerUrl},
        FALSE
      )
    `;
    createdQuizId = id;

    for (const q of questions) {
      const qId = `${id}-q${q.orderIndex}-${crypto.randomBytes(3).toString("hex")}`;
      await sql`
        INSERT INTO questions (
          id, quiz_id, order_idx, prompt, question_type,
          options_json, correct_index, time_limit_sec, points,
          double_points, explanation
        )
        VALUES (
          ${qId}, ${id}, ${q.orderIndex}, ${q.prompt}, ${q.questionType},
          ${JSON.stringify(q.options)}::jsonb,
          ${q.correctIndex},
          ${q.timeLimitSec},
          ${q.points},
          ${q.doublePoints},
          ${q.explanation}
        )
      `;
    }

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    if (createdQuizId) {
      try {
        await getSql()`DELETE FROM quizzes WHERE id = ${createdQuizId}`;
      } catch {
        // ignore rollback failure
      }
    }
    console.error("POST /api/quizzes error:", err);
    return NextResponse.json(
      { error: "Failed to create quiz." },
      { status: 500 }
    );
  }
}

