import sql from "@/app/api/utils/sql";

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { bloodBankId, bloodGroup, status, unitsAvailable } = body;

    if (
      !bloodBankId ||
      !bloodGroup ||
      !status ||
      unitsAvailable === undefined
    ) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // Check if record exists
    const existing = await sql`
      SELECT * FROM blood_availability
      WHERE blood_bank_id = ${bloodBankId} AND blood_group = ${bloodGroup}
    `;

    let result;
    if (existing.length > 0) {
      // Update existing
      result = await sql`
        UPDATE blood_availability
        SET status = ${status}, units_available = ${unitsAvailable}, last_updated = CURRENT_TIMESTAMP
        WHERE blood_bank_id = ${bloodBankId} AND blood_group = ${bloodGroup}
        RETURNING *
      `;
    } else {
      // Insert new
      result = await sql`
        INSERT INTO blood_availability (blood_bank_id, blood_group, status, units_available)
        VALUES (${bloodBankId}, ${bloodGroup}, ${status}, ${unitsAvailable})
        RETURNING *
      `;
    }

    // Create notification if low stock
    if (status === "low" || status === "unavailable") {
      const bloodBank =
        await sql`SELECT name, city FROM blood_banks WHERE id = ${bloodBankId}`;

      await sql`
        INSERT INTO notifications (type, title, message, blood_group, location)
        VALUES (
          'low_stock',
          ${`${bloodGroup} ${status === "unavailable" ? "Unavailable" : "Low Stock"}`},
          ${`${bloodGroup} is ${status} at ${bloodBank[0].name}, ${bloodBank[0].city}`},
          ${bloodGroup},
          ${bloodBank[0].city}
        )
      `;
    }

    return Response.json({ availability: result[0] });
  } catch (error) {
    console.error("Error updating blood availability:", error);
    return Response.json(
      { error: "Failed to update blood availability" },
      { status: 500 },
    );
  }
}
