import { ensureDatabase, getSql } from "@/lib/db";
import { HomePortal } from "@/components/HomePortal";
import type { QuizSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initialQuizzes: QuizSummary[] = [];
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
    initialQuizzes = rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      description: String(r.description ?? ""),
      category: String(r.category ?? "General"),
      isDefault: Boolean(r.is_default),
      questionCount: Number(r.question_count ?? 0),
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    }));
  } catch (err) {
    console.error("Failed loading initial quizzes on HomePage:", err);
  }

  return <HomePortal initialQuizzes={initialQuizzes} />;
}

