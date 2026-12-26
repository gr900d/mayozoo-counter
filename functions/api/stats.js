
export async function onRequestGet({ env }) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  try {
    const data = await env.YOUTUBE_VIEW_HISTORY.get(
      "latest",
      "json"
    );

    if (!data) {
      return Response.json(
        { error: "まだ再生回数を取得していません" },
        { status: 503, headers }
      );
    }

    return Response.json(data, {
      status: 200,
      headers
    });
  } catch (error) {
    console.error("Stats function error:", error);

    return Response.json(
      { error: "データ取得エラー" },
      { status: 500, headers }
    );
  }
}
