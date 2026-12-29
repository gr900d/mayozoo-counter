
export async function onRequestGet({ env }) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  try {
    const result = await env.DB.prepare(
      `SELECT view_count, title, updated_at
       FROM latest_stats
       WHERE id = 1`
    ).first();

    if (!result) {
      return Response.json(
        { error: "まだ再生回数を取得していません" },
        { status: 503, headers }
      );
    }

    return Response.json({
      viewCount: result.view_count,
      title: result.title,
      updatedAt: result.updated_at
    }, {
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
