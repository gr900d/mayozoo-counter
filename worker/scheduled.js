const VIDEO_ID = "TfvYFX06Mes";
const HISTORY_HOURS = 48;

async function updateStats(env) {
  const apiKey = env.YOUTUBE_API_KEY;

  if (!apiKey) {
    throw new Error("YOUTUBE_API_KEY is not configured");
  }

  if (!env.DB) {
    throw new Error("D1 database is not configured");
  }

  const url = new URL(
    "https://www.googleapis.com/youtube/v3/videos"
  );

  url.searchParams.set("part", "statistics,snippet");
  url.searchParams.set("id", VIDEO_ID);
  url.searchParams.set("key", apiKey);

  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok || !data.items?.length) {
    throw new Error(
      data.error?.message || "YouTube API request failed"
    );
  }

  const video = data.items[0];
  const currentCount = Number(video.statistics.viewCount);
  const title = video.snippet.title;
  const now = Date.now();

  if (!Number.isFinite(currentCount)) {
    throw new Error("Invalid YouTube view count");
  }

  const cutoff =
    now - HISTORY_HOURS * 60 * 60 * 1000;

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO view_samples
       (sampled_at, view_count)
       VALUES (?, ?)`
    ).bind(now, currentCount),

    env.DB.prepare(
      `INSERT INTO latest_stats
       (id, view_count, title, updated_at)
       VALUES (1, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         view_count = excluded.view_count,
         title = excluded.title,
         updated_at = excluded.updated_at`
    ).bind(currentCount, title, now),

    env.DB.prepare(
      `DELETE FROM view_samples
       WHERE sampled_at < ?`
    ).bind(cutoff)
  ]);
}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(updateStats(env));
  },

  async fetch() {
    return new Response("YouTube counter Worker is running.");
  }
};
