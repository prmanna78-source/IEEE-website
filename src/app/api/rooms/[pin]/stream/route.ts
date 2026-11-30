import { getHostSession } from "@/lib/auth";
import { ensureDatabase, getSql } from "@/lib/db";
import { getRoomState } from "@/lib/game";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ pin: string }> }
) {
  const { pin } = await ctx.params;
  const url = new URL(req.url);
  const playerId = url.searchParams.get("playerId");
  const hostSecret = url.searchParams.get("hostSecret");

  await ensureDatabase();
  const sql = getSql();

  let isHost = false;
  if (hostSecret) {
    const r = await sql`SELECT host_secret FROM rooms WHERE pin = ${pin}`;
    if (r.length > 0 && String(r[0].host_secret) === hostSecret) {
      isHost = true;
    }
  } else if (!playerId && (await getHostSession())) {
    isHost = true;
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      let lastVersion = -1;
      let lastPresenceTouchMs = 0;
      let lastStaleSweepMs = 0;
      const startedAt = Date.now();
      const maxStreamMs = 220_000; // Cleanly close before Vercel 300s limit; EventSource reconnects automatically.

      const cleanup = () => {
        if (!closed) {
          closed = true;
          clearInterval(pollTimer);
          clearInterval(pingTimer);
          try {
            controller.close();
          } catch {
            // already closed
          }
        }
      };

      req.signal.addEventListener("abort", cleanup);

      const pushSnapshot = async () => {
        if (closed) return;
        try {
          const now = Date.now();
          if (playerId && now - lastPresenceTouchMs >= 8_000) {
            lastPresenceTouchMs = now;
            await sql`
              UPDATE players
              SET last_seen_at = NOW()
              WHERE id = ${playerId}
                AND room_pin = ${pin}
                AND kicked = FALSE
                AND left_at IS NULL
            `;
          } else if (isHost && now - lastStaleSweepMs >= 5_000) {
            lastStaleSweepMs = now;
            await sql`
              WITH expired AS (
                UPDATE players
                SET left_at = NOW()
                WHERE room_pin = ${pin}
                  AND kicked = FALSE
                  AND left_at IS NULL
                  AND last_seen_at < NOW() - INTERVAL '25 seconds'
                RETURNING id
              )
              UPDATE rooms
              SET version = version + 1, updated_at = NOW()
              WHERE pin = ${pin} AND EXISTS (SELECT 1 FROM expired)
            `;
          }

          const vRows = await sql`
            SELECT version, status FROM rooms WHERE pin = ${pin}
          `;
          if (vRows.length === 0) {
            controller.enqueue(
              encoder.encode(
                `event: not_found\ndata: ${JSON.stringify({ pin })}\n\n`
              )
            );
            cleanup();
            return;
          }
          const ver = Number(vRows[0].version);
          if (ver !== lastVersion) {
            const state = await getRoomState(pin, { playerId, isHost });
            if (state && !closed) {
              lastVersion = state.version;
              controller.enqueue(
                encoder.encode(`event: state\ndata: ${JSON.stringify(state)}\n\n`)
              );
            }
          }
          if (Date.now() - startedAt > maxStreamMs) {
            cleanup();
          }
        } catch (err) {
          console.error("SSE stream poll error:", err);
        }
      };

      await pushSnapshot();

      const pollTimer = setInterval(() => {
        void pushSnapshot();
      }, 650);

      const pingTimer = setInterval(() => {
        if (!closed) {
          try {
            controller.enqueue(encoder.encode(`: keepalive\n\n`));
          } catch {
            cleanup();
          }
        }
      }, 15_000);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

