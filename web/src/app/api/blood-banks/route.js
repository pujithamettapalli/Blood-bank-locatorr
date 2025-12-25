import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const city = searchParams.get("city");
    const bloodGroup = searchParams.get("bloodGroup");
    const lat = searchParams.get("lat");
    const lng = searchParams.get("lng");

    let query = `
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
      WHERE 1=1
    `;

    const params = [];
    let paramCount = 0;

    if (city) {
      paramCount++;
      query += ` AND LOWER(bb.city) = LOWER($${paramCount})`;
      params.push(city);
    }

    if (bloodGroup) {
      paramCount++;
      query += ` AND ba.blood_group = $${paramCount}`;
      params.push(bloodGroup);
    }

    query += ` GROUP BY bb.id ORDER BY bb.name`;

    const bloodBanks = await sql(query, params);

    // Calculate distance if user location provided
    if (lat && lng) {
      const userLat = parseFloat(lat);
      const userLng = parseFloat(lng);

      bloodBanks.forEach((bank) => {
        const distance = calculateDistance(
          userLat,
          userLng,
          parseFloat(bank.latitude),
          parseFloat(bank.longitude),
        );
        bank.distance = distance;
      });

      // Sort by distance
      bloodBanks.sort((a, b) => a.distance - b.distance);
    }

    return Response.json({ bloodBanks });
  } catch (error) {
    console.error("Error fetching blood banks:", error);
    return Response.json(
      { error: "Failed to fetch blood banks" },
      { status: 500 },
    );
  }
}

// Haversine formula to calculate distance between two coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return distance;
}
