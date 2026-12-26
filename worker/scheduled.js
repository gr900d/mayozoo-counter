
const VIDEO_ID = "TfvYFX06Mes";
const HISTORY_HOURS = 48;

async function updateStats(env) {
 const apiKey = env.YOUTUBE_API_KEY;

console.log("API key exists:", Boolean(apiKey));

if (!apiKey) {
  throw new Error("YOUTUBE_API_KEY is not configured");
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
  const now = Date.now();

  if (!Number.isFinite(currentCount)) {
    throw new Error("Invalid YouTube view count");
  }

  const store = env.YOUTUBE_VIEW_HISTORY;

  const saved = await store.get(VIDEO_ID, "json");

  const history =
    saved && Array.isArray(saved.history)
      ? saved.history
      : [];

  history.push({
    time: now,
    count: currentCount
  });

  const cutoff =
    now - HISTORY_HOURS * 60 * 60 * 1000;

  const recentHistory = history.filter(item =>
    Number.isFinite(Number(item.time)) &&
    Number(item.time) >= cutoff
  );

  await store.put(
    VIDEO_ID,
    JSON.stringify({ history: recentHistory })
  );

  await store.put(
    "latest",
    JSON.stringify({
      viewCount: currentCount,
      title: video.snippet.title,
      updatedAt: now
    })
  );
}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(updateStats(env));
  }
};
