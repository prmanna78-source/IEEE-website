import { getHostSession } from "@/lib/auth";
import { ensureDatabase, getSql } from "@/lib/db";
import { HomePortal } from "@/components/HomePortal";
import type { QuizSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getHostSession();
  let initialQuizzes: QuizSummary[] = [];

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
    initialQuizzes = rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      description: String(r.description ?? ""),
      category: String(r.category ?? "General"),
      bannerUrl: String(r.banner_url ?? ""),
      isDefault: Boolean(r.is_default),
      questionCount: Number(r.question_count ?? 0),
      updatedAt: new Date(String(r.updated_at)).toISOString(),
      isLive: Boolean(r.is_live),
    }));
  } catch (err) {
    console.error("Failed loading initial quizzes on HomePage:", err);
  }

  return (
    <HomePortal
      initialQuizzes={initialQuizzes}
      initialHostEmail={session?.email ?? null}
    />
  );
}
