
const VIDEO_ID = "TfvYFX06Mes";
const JAPAN_OFFSET = 9 * 60 * 60 * 1000;

export async function onRequestGet({ env }) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  try {
    const store = env.YOUTUBE_VIEW_HISTORY;

    const saved = await store.get(VIDEO_ID, "json");
    const latest = await store.get("latest", "json");

    if (!saved || !Array.isArray(saved.history) || !latest) {
      return Response.json({
        todayIncrease: null,
        hourlyIncrease: null,
        yesterdayIncrease: null
      }, { headers });
    }

    const history = saved.history
      .filter(item =>
        Number.isFinite(Number(item.time)) &&
        Number.isFinite(Number(item.count))
      )
      .map(item => ({
        time: Number(item.time),
        count: Number(item.count)
      }))
      .sort((a, b) => a.time - b.time);

    const now = Date.now();
    const currentCount = Number(latest.viewCount);

    if (!Number.isFinite(currentCount) || history.length === 0) {
      return Response.json({
        todayIncrease: null,
        hourlyIncrease: null,
        yesterdayIncrease: null
      }, { headers });
    }

    const japanNow = new Date(now + JAPAN_OFFSET);

    const todayMidnight = Date.UTC(
      japanNow.getUTCFullYear(),
      japanNow.getUTCMonth(),
      japanNow.getUTCDate()
    ) - JAPAN_OFFSET;

    const yesterdayMidnight =
      todayMidnight - 24 * 60 * 60 * 1000;

    const getRecordBefore = time => {
      for (let i = history.length - 1; i >= 0; i--) {
        if (history[i].time <= time) {
          return history[i];
        }
      }
      return null;
    };

    const todayStart = getRecordBefore(todayMidnight);
    const yesterdayStart = getRecordBefore(yesterdayMidnight);
    const yesterdayEnd = getRecordBefore(todayMidnight);
    const hourlyStart = getRecordBefore(
      now - 60 * 60 * 1000
    );

    return Response.json({
      todayIncrease: todayStart
        ? Math.max(0, currentCount - todayStart.count)
        : null,

      hourlyIncrease: hourlyStart
        ? Math.max(0, currentCount - hourlyStart.count)
        : null,

      yesterdayIncrease:
        yesterdayStart && yesterdayEnd
          ? Math.max(0, yesterdayEnd.count - yesterdayStart.count)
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
