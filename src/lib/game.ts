import crypto from "node:crypto";
import { sanitizeAvatarId } from "./avatars";
import { ensureDatabase, getSql } from "./db";
import type {
  LeaderboardEntry,
  QuestionType,
  RoomStatePayload,
  RoomStatus,
  SafeQuestionView,
  SparkKind,
} from "./types";

export function generatePin(): string {
  return String(crypto.randomInt(100000, 999999));
}

export function generateSecret(): string {
  return crypto.randomBytes(16).toString("hex");
}

export function sanitizeNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").slice(0, 22);
}

/**
 * Computes full authoritative room state from Neon Postgres.
 * Never leaks correct answer index or explanation while question is active to non-hosts.
 */
export async function getRoomState(
  pin: string,
  options?: { playerId?: string | null; isHost?: boolean }
): Promise<RoomStatePayload | null> {
  await ensureDatabase();
  const sql = getSql();
  const playerId = options?.playerId ?? null;
  const isHost = options?.isHost ?? false;

  const roomRows = await sql`
    SELECT
      r.pin, r.quiz_id, r.status, r.current_q_idx, r.question_started_at,
      r.locked, r.show_mascot, r.version,
      EXTRACT(EPOCH FROM NOW()) * 1000 AS server_now_ms,
      EXTRACT(EPOCH FROM r.question_started_at) * 1000 AS q_start_ms,
      qz.title AS quiz_title
    FROM rooms r
    JOIN quizzes qz ON qz.id = r.quiz_id
    WHERE r.pin = ${pin}
  `;

  if (roomRows.length === 0) return null;
  const room = roomRows[0];
  const status = room.status as RoomStatus;
  const currentQIdx = Number(room.current_q_idx);
  const serverNowMs = Math.round(Number(room.server_now_ms));
  const questionStartedAtMs =
    room.q_start_ms !== null && room.q_start_ms !== undefined
      ? Math.round(Number(room.q_start_ms))
      : null;

  const [questionRows, playerRows, answerRows, sparkRows] = await Promise.all([
    sql`
      SELECT
        order_idx, prompt, question_type, options_json, correct_index,
        time_limit_sec, points, double_points, explanation
      FROM questions
      WHERE quiz_id = ${room.quiz_id}
      ORDER BY order_idx ASC
    `,
    sql`
      SELECT
        id, nickname, avatar, score, streak, best_streak, last_delta, last_correct,
        last_response_ms, prev_rank, kicked, left_at
      FROM players
      WHERE room_pin = ${pin}
      ORDER BY score DESC, last_answered_at ASC NULLS LAST, joined_at ASC
    `,
    currentQIdx >= 0
      ? sql`
          SELECT a.player_id, a.choice_idx, a.is_correct, a.response_ms, p.nickname, p.avatar
          FROM answers a
          JOIN players p ON p.id = a.player_id
          WHERE a.room_pin = ${pin} AND a.q_idx = ${currentQIdx}
        `
      : Promise.resolve([]),
    status === "lobby"
      ? sql`
          SELECT id, nickname, avatar, kind
          FROM sparks
          WHERE room_pin = ${pin}
            AND created_at > NOW() - INTERVAL '12 seconds'
          ORDER BY created_at DESC
          LIMIT 16
        `
      : Promise.resolve([]),
  ]);

  const totalQuestions = questionRows.length;
  const rawQ =
    currentQIdx >= 0 && currentQIdx < totalQuestions
      ? questionRows[currentQIdx]
      : null;

  const revealAnswers =
    isHost ||
    status === "reveal" ||
    status === "leaderboard" ||
    status === "finished";

  let currentQuestion: SafeQuestionView | null = null;
  let questionEndsAtMs: number | null = null;

  if (rawQ) {
    const opts = Array.isArray(rawQ.options_json)
      ? (rawQ.options_json as string[])
      : (JSON.parse(String(rawQ.options_json)) as string[]);
    const timeLimitSec = Number(rawQ.time_limit_sec);

    if (questionStartedAtMs !== null) {
      questionEndsAtMs = questionStartedAtMs + timeLimitSec * 1000;
    }

    currentQuestion = {
      orderIndex: Number(rawQ.order_idx),
      totalQuestions,
      prompt: String(rawQ.prompt),
      questionType: rawQ.question_type as QuestionType,
      options: opts,
      timeLimitSec,
      points: Number(rawQ.points),
      doublePoints: Boolean(rawQ.double_points),
      ...(revealAnswers
        ? {
            correctIndex: Number(rawQ.correct_index),
            explanation: String(rawQ.explanation ?? ""),
          }
        : {}),
    };
  }

  const activePlayers = playerRows.filter((p) => !p.kicked && !p.left_at);
  const activePlayerIds = new Set(activePlayers.map((p) => String(p.id)));
  const activeAnswerRows = answerRows.filter((a) =>
    activePlayerIds.has(String(a.player_id))
  );
  const leaderboard: LeaderboardEntry[] = activePlayers.map((p, idx) => {
    const rank = idx + 1;
    const prevRank = Number(p.prev_rank ?? 0);
    const rankDelta = prevRank > 0 ? prevRank - rank : 0;
    return {
      playerId: String(p.id),
      nickname: String(p.nickname),
      avatar: sanitizeAvatarId(p.avatar),
      score: Number(p.score),
      streak: Number(p.streak),
      bestStreak: Number(p.best_streak),
      lastDelta: Number(p.last_delta),
      lastCorrect:
        p.last_correct === null || p.last_correct === undefined
          ? null
          : Boolean(p.last_correct),
      lastResponseMs:
        p.last_response_ms === null || p.last_response_ms === undefined
          ? null
          : Number(p.last_response_ms),
      rank,
      prevRank,
      rankDelta,
    };
  });

  let optionCounts: number[] | null = null;
  let fastestPlayer: { nickname: string; avatar: string; responseMs: number } | null = null;

  if (currentQuestion && (isHost || status === "reveal" || status === "leaderboard")) {
    const counts = new Array<number>(currentQuestion.options.length).fill(0);
    for (const ans of answerRows) {
      const c = Number(ans.choice_idx);
      if (c >= 0 && c < counts.length) {
        counts[c] += 1;
      }
      if (
        (status === "reveal" || status === "leaderboard" || status === "finished") &&
        Boolean(ans.is_correct)
      ) {
        const ms = Number(ans.response_ms);
        if (!fastestPlayer || ms < fastestPlayer.responseMs) {
          fastestPlayer = {
            nickname: String(ans.nickname),
            avatar: sanitizeAvatarId(ans.avatar),
            responseMs: ms,
          };
        }
      }
    }
    optionCounts = counts;
  }

  let me: RoomStatePayload["me"] = null;
  if (playerId) {
    const rawMe = playerRows.find((p) => String(p.id) === playerId);
    if (rawMe) {
      const lbIdx = leaderboard.findIndex((l) => l.playerId === playerId);
      const lbEntry = lbIdx >= 0 ? leaderboard[lbIdx] : null;
      const myAnswer = answerRows.find((a) => String(a.player_id) === playerId);
      const aboveEntry = lbIdx > 0 ? leaderboard[lbIdx - 1] : null;
      const myScore = Number(rawMe.score);
      const aheadGap =
        aboveEntry && aboveEntry.score > myScore
          ? {
              nickname: aboveEntry.nickname,
              rank: aboveEntry.rank,
              pointsBehind: aboveEntry.score - myScore,
            }
          : null;

      me = {
        playerId: String(rawMe.id),
        nickname: String(rawMe.nickname),
        avatar: sanitizeAvatarId(rawMe.avatar),
        score: myScore,
        streak: Number(rawMe.streak),
        bestStreak: Number(rawMe.best_streak),
        lastDelta: Number(rawMe.last_delta),
        lastCorrect:
          rawMe.last_correct === null || rawMe.last_correct === undefined
            ? null
            : Boolean(rawMe.last_correct),
        lastResponseMs:
          rawMe.last_response_ms === null || rawMe.last_response_ms === undefined
            ? null
            : Number(rawMe.last_response_ms),
        rank: lbEntry ? lbEntry.rank : leaderboard.length + 1,
        prevRank: lbEntry ? lbEntry.prevRank : 0,
        rankDelta: lbEntry ? lbEntry.rankDelta : 0,
        kicked: Boolean(rawMe.kicked),
        submittedChoice:
          myAnswer !== undefined ? Number(myAnswer.choice_idx) : null,
        aheadGap,
      };
    }
  }

  return {
    pin: String(room.pin),
    quizId: String(room.quiz_id),
    quizTitle: String(room.quiz_title),
    status,
    currentQIdx,
    totalQuestions,
    locked: Boolean(room.locked),
    showMascot: Boolean(room.show_mascot),
    version: Number(room.version),
    serverNowMs,
    questionStartedAtMs,
    questionEndsAtMs,
    playerCount: activePlayers.length,
    answeredCount: activeAnswerRows.length,
    optionCounts,
    fastestPlayer,
    sparks: sparkRows.map((s) => ({
      id: String(s.id),
      nickname: String(s.nickname),
      avatar: sanitizeAvatarId(s.avatar),
      kind: s.kind as SparkKind,
    })),
    currentQuestion,
    players: activePlayers.map((p) => ({
      id: String(p.id),
      nickname: String(p.nickname),
      avatar: sanitizeAvatarId(p.avatar),
      score: Number(p.score),
    })),
    leaderboard: leaderboard.slice(0, 25),
    me,
  };
}
