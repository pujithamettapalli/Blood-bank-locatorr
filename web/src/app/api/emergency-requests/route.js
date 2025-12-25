import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const requests = await sql`
      SELECT * FROM emergency_requests
      WHERE status = 'active'
      ORDER BY 
        CASE emergency_level
          WHEN 'critical' THEN 1
          WHEN 'urgent' THEN 2
          WHEN 'moderate' THEN 3
        END,
        created_at DESC
    `;

    return Response.json({ requests });
  } catch (error) {
    console.error("Error fetching emergency requests:", error);
    return Response.json(
      { error: "Failed to fetch emergency requests" },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      bloodGroup,
      hospitalName,
      location,
      city,
      latitude,
      longitude,
      contactNumber,
      emergencyLevel,
    } = body;

    if (
      !bloodGroup ||
      !hospitalName ||
      !location ||
      !city ||
      !contactNumber ||
      !emergencyLevel
    ) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const result = await sql`
      INSERT INTO emergency_requests 
        (blood_group, hospital_name, location, city, latitude, longitude, contact_number, emergency_level)
      VALUES 
        (${bloodGroup}, ${hospitalName}, ${location}, ${city}, ${latitude || null}, ${longitude || null}, ${contactNumber}, ${emergencyLevel})
      RETURNING *
    `;

    // Create notification
    await sql`
      INSERT INTO notifications (type, title, message, blood_group, location)
      VALUES (
        'emergency',
        ${`URGENT: ${bloodGroup} Blood Needed`},
        ${`Emergency request for ${bloodGroup} at ${hospitalName}, ${location}`},
        ${bloodGroup},
        ${location}
      )
    `;

    return Response.json({ request: result[0] }, { status: 201 });
  } catch (error) {
    console.error("Error creating emergency request:", error);
    return Response.json(
      { error: "Failed to create emergency request" },
      { status: 500 },
    );
  }
}
