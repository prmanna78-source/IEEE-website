import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureDatabase, getSql } from "@/lib/db";
import { getRoomState } from "@/lib/game";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ pin: string }> }
) {
  try {
    await ensureDatabase();
    const { pin } = await ctx.params;
    const body = (await req.json()) as {
      playerId?: string;
      qIdx?: number;
      choiceIdx?: number;
    };

    const playerId = (body.playerId ?? "").trim();
    const qIdx = Number(body.qIdx);
    const choiceIdx = Number(body.choiceIdx);

    if (!playerId || !Number.isInteger(qIdx) || !Number.isInteger(choiceIdx)) {
      return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    }

    const sql = getSql();
    const rows = await sql`
      SELECT
        r.pin, r.quiz_id, r.status, r.current_q_idx,
        EXTRACT(EPOCH FROM NOW()) * 1000 AS now_ms,
        EXTRACT(EPOCH FROM r.question_started_at) * 1000 AS start_ms,
        q.correct_index, q.time_limit_sec, q.points, q.double_points, q.options_json
      FROM rooms r
      JOIN questions q ON q.quiz_id = r.quiz_id AND q.order_idx = r.current_q_idx
      WHERE r.pin = ${pin}
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "Active question not found." }, { status: 404 });
    }

    const r = rows[0];
    if (r.status !== "question" || Number(r.current_q_idx) !== qIdx) {
      return NextResponse.json(
        { error: "Question is no longer accepting answers." },
        { status: 409 }
      );
    }

    const opts = Array.isArray(r.options_json)
      ? (r.options_json as string[])
      : (JSON.parse(String(r.options_json)) as string[]);
    if (choiceIdx < 0 || choiceIdx >= opts.length) {
      return NextResponse.json({ error: "Invalid option choice." }, { status: 400 });
    }

    const pRows = await sql`
      SELECT id, streak, best_streak, kicked
      FROM players
      WHERE id = ${playerId} AND room_pin = ${pin}
    `;
    if (pRows.length === 0 || pRows[0].kicked) {
      return NextResponse.json(
        { error: "Player session not authorized." },
        { status: 403 }
      );
    }
    const player = pRows[0];

    const timeLimitMs = Number(r.time_limit_sec) * 1000;
    const elapsedMs = Math.max(0, Number(r.now_ms) - Number(r.start_ms));
    // 1.5s grace period for network transport latency
    if (elapsedMs > timeLimitMs + 1500) {
      return NextResponse.json(
        { error: "Time expired for this question." },
        { status: 409 }
      );
    }

    const isCorrect = choiceIdx === Number(r.correct_index);
    const basePoints = Number(r.points) * (r.double_points ? 2 : 1);
    const clampedElapsed = Math.min(elapsedMs, timeLimitMs);
    const remainingRatio = Math.max(0, 1 - clampedElapsed / timeLimitMs);

    const prevStreak = Number(player.streak);
    const nextStreak = isCorrect ? prevStreak + 1 : 0;
    const nextBestStreak = Math.max(Number(player.best_streak), nextStreak);

    let pointsAwarded = 0;
    if (isCorrect) {
      const speedPoints = Math.round(basePoints * (0.5 + 0.5 * remainingRatio));
      const streakBonus = nextStreak > 1 ? 100 * Math.min(nextStreak - 1, 5) : 0;
      pointsAwarded = speedPoints + streakBonus;
    }

    const ansId = `a-${crypto.randomBytes(6).toString("hex")}`;
    const inserted = await sql`
      INSERT INTO answers (
        id, room_pin, q_idx, player_id, choice_idx, is_correct, response_ms, points_awarded
      )
      VALUES (
        ${ansId}, ${pin}, ${qIdx}, ${playerId}, ${choiceIdx},
        ${isCorrect}, ${Math.round(clampedElapsed)}, ${pointsAwarded}
      )
      ON CONFLICT (room_pin, q_idx, player_id) DO NOTHING
      RETURNING id
    `;

    if (inserted.length === 0) {
      return NextResponse.json(
        { error: "Answer already recorded for this question." },
        { status: 409 }
      );
    }

    await sql`
      UPDATE players
      SET
        score = score + ${pointsAwarded},
        streak = ${nextStreak},
        best_streak = ${nextBestStreak},
        last_delta = ${pointsAwarded},
        last_correct = ${isCorrect},
        last_response_ms = ${Math.round(clampedElapsed)},
        last_answered_at = NOW(),
        left_at = NULL,
        last_seen_at = NOW()
      WHERE id = ${playerId}
    `;

    await sql`
      UPDATE rooms
      SET version = version + 1, updated_at = NOW()
      WHERE pin = ${pin}
    `;

    const state = await getRoomState(pin, { playerId });
    return NextResponse.json({ ok: true, submittedChoice: choiceIdx, state });
  } catch (err) {
    console.error("POST /api/rooms/[pin]/answer error:", err);
    return NextResponse.json(
      { error: "Failed to submit answer." },
      { status: 500 }
    );
  }
}

