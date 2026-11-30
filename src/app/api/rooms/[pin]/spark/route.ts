import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { sanitizeAvatarId } from "@/lib/avatars";
import { ensureDatabase, getSql } from "@/lib/db";
import type { SparkKind } from "@/lib/types";

const ALLOWED_SPARKS = new Set<SparkKind>(["bolt", "flame", "rocket", "clap"]);

export async function POST(
  req: Request,
  ctx: { params: Promise<{ pin: string }> }
) {
  try {
    await ensureDatabase();
    const { pin } = await ctx.params;
    const body = (await req.json()) as {
      playerId?: string;
      kind?: SparkKind;
    };

    const playerId = (body.playerId ?? "").trim();
    const kind = body.kind;
    if (!playerId || !kind || !ALLOWED_SPARKS.has(kind)) {
      return NextResponse.json({ error: "Invalid spark." }, { status: 400 });
    }

    const sql = getSql();
    const pRows = await sql`
      SELECT id, nickname, avatar, kicked
      FROM players
      WHERE id = ${playerId} AND room_pin = ${pin}
    `;
    if (pRows.length === 0 || pRows[0].kicked) {
      return NextResponse.json({ error: "Player not in room." }, { status: 403 });
    }

    const id = `sp-${crypto.randomBytes(5).toString("hex")}`;
    await sql`
      UPDATE players
      SET left_at = NULL, last_seen_at = NOW()
      WHERE id = ${playerId} AND room_pin = ${pin}
    `;
    await sql`
      INSERT INTO sparks (id, room_pin, nickname, avatar, kind)
      VALUES (${id}, ${pin}, ${String(pRows[0].nickname)}, ${sanitizeAvatarId(pRows[0].avatar)}, ${kind})
    `;
    await sql`
      UPDATE rooms
      SET version = version + 1, updated_at = NOW()
      WHERE pin = ${pin}
    `;

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("POST /api/rooms/[pin]/spark error:", err);
    return NextResponse.json({ error: "Failed to send spark." }, { status: 500 });
  }
}

