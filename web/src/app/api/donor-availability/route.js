import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const bloodGroup = searchParams.get("bloodGroup");
    const city = searchParams.get("city");

    let query = `
      SELECT * FROM donor_availability
      WHERE is_available = true
    `;

    const params = [];
    let paramCount = 0;

    if (bloodGroup) {
      paramCount++;
      query += ` AND blood_group = $${paramCount}`;
      params.push(bloodGroup);
    }

    if (city) {
      paramCount++;
      query += ` AND LOWER(city) = LOWER($${paramCount})`;
      params.push(city);
    }

    query += ` ORDER BY created_at DESC`;

    const donors = await sql(query, params);

    return Response.json({ donors });
  } catch (error) {
    console.error("Error fetching donors:", error);
    return Response.json({ error: "Failed to fetch donors" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      donorName,
      bloodGroup,
      contactNumber,
      city,
      latitude,
      longitude,
      lastDonationDate,
    } = body;

    if (!donorName || !bloodGroup || !contactNumber || !city) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const result = await sql`
      INSERT INTO donor_availability 
        (donor_name, blood_group, contact_number, city, latitude, longitude, last_donation_date, is_available)
      VALUES 
        (${donorName}, ${bloodGroup}, ${contactNumber}, ${city}, ${latitude || null}, ${longitude || null}, ${lastDonationDate || null}, true)
      RETURNING *
    `;

    // Create notification
    await sql`
      INSERT INTO notifications (type, title, message, blood_group, location)
      VALUES (
        'donor_available',
        ${`New ${bloodGroup} Donor Available`},
        ${`${donorName} is available to donate ${bloodGroup} in ${city}`},
        ${bloodGroup},
        ${city}
      )
    `;

    return Response.json({ donor: result[0] }, { status: 201 });
  } catch (error) {
    console.error("Error registering donor:", error);
    return Response.json(
      { error: "Failed to register donor" },
      { status: 500 },
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { id, isAvailable } = body;

    if (!id || isAvailable === undefined) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const result = await sql`
      UPDATE donor_availability
      SET is_available = ${isAvailable}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ${id}
      RETURNING *
    `;

    return Response.json({ donor: result[0] });
  } catch (error) {
    console.error("Error updating donor availability:", error);
    return Response.json(
      { error: "Failed to update donor availability" },
      { status: 500 },
    );
  }
}
