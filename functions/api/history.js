
const JAPAN_OFFSET = 9 * 60 * 60 * 1000;

export async function onRequestGet({ env }) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  try {
    const now = Date.now();

    const latest = await env.DB.prepare(
      `SELECT view_count
       FROM latest_stats
       WHERE id = 1`
    ).first();

    const result = await env.DB.prepare(
      `SELECT sampled_at, view_count
       FROM view_samples
       WHERE sampled_at >= ?
       ORDER BY sampled_at ASC`
    ).bind(now - 48 * 60 * 60 * 1000).all();

    const history = result.results || [];

    if (!latest || history.length === 0) {
      return Response.json({
        todayIncrease: null,
        hourlyIncrease: null,
        yesterdayIncrease: null
      }, { headers });
    }

    const currentCount = Number(latest.view_count);

    if (!Number.isFinite(currentCount)) {
      return Response.json({
        todayIncrease: null,
        hourlyIncrease: null,
        yesterdayIncrease: null
      }, { headers });
    }

    const getRecordBefore = time => {
      for (let i = history.length - 1; i >= 0; i--) {
        if (Number(history[i].sampled_at) <= time) {
          return history[i];
        }
      }
      return null;
    };

    const japanNow = new Date(now + JAPAN_OFFSET);

    const todayMidnight = Date.UTC(
      japanNow.getUTCFullYear(),
      japanNow.getUTCMonth(),
      japanNow.getUTCDate()
    ) - JAPAN_OFFSET;

    const yesterdayMidnight =
      todayMidnight - 24 * 60 * 60 * 1000;

    const todayStart = getRecordBefore(todayMidnight);
    const yesterdayStart = getRecordBefore(yesterdayMidnight);
    const yesterdayEnd = getRecordBefore(todayMidnight);
    const hourlyStart = getRecordBefore(
      now - 60 * 60 * 1000
    );

    return Response.json({
      todayIncrease: todayStart
        ? Math.max(0, currentCount - Number(todayStart.view_count))
        : null,

      hourlyIncrease: hourlyStart
        ? Math.max(0, currentCount - Number(hourlyStart.view_count))
        : null,

      yesterdayIncrease:
        yesterdayStart && yesterdayEnd
          ? Math.max(
              0,
              Number(yesterdayEnd.view_count) -
              Number(yesterdayStart.view_count)
            )
          : null
    }, { headers });

  } catch (error) {
    console.error("History function error:", error);

    return Response.json(
      { error: "履歴の取得中にエラーが発生しました" },
      { status: 500, headers }
    );
  }
}
