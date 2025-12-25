import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const notifications = await sql`
      SELECT * FROM notifications
      ORDER BY created_at DESC
      LIMIT 50
    `;

    return Response.json({ notifications });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return Response.json(
      { error: "Failed to fetch notifications" },
      { status: 500 },
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { id } = body;

    await sql`
      UPDATE notifications
      SET is_read = true
      WHERE id = ${id}
    `;

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error updating notification:", error);
    return Response.json(
      { error: "Failed to update notification" },
      { status: 500 },
    );
  }
}
