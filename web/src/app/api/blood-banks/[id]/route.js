import sql from "@/app/api/utils/sql";

export async function GET(request, { params }) {
  try {
    const { id } = params;

    const bloodBanks = await sql`
      SELECT 
        bb.*,
        json_agg(
          json_build_object(
            'blood_group', ba.blood_group,
            'status', ba.status,
            'units_available', ba.units_available,
            'last_updated', ba.last_updated
          ) ORDER BY ba.blood_group
        ) as availability
      FROM blood_banks bb
      LEFT JOIN blood_availability ba ON bb.id = ba.blood_bank_id
      WHERE bb.id = ${id}
      GROUP BY bb.id
    `;

    if (bloodBanks.length === 0) {
      return Response.json({ error: "Blood bank not found" }, { status: 404 });
    }

    return Response.json({ bloodBank: bloodBanks[0] });
  } catch (error) {
    console.error("Error fetching blood bank:", error);
    return Response.json(
      { error: "Failed to fetch blood bank" },
      { status: 500 },
    );
  }
}
