import db from "@/lib/db";
import { getDemoProfileById } from "@/lib/demo-profiles";
import { unstable_cache } from "next/cache";

const getCachedProfiles = unstable_cache(
  async (gender, district) => {
    let sql = `
      SELECT
        users.id,
        users.full_name,
        users.gender,
        profiles.birth_place,
        profiles.district,
        profiles.occupation,
        profiles.education,
        profiles.visibility,
        profiles.profile_for,
        photos.image_url
      FROM users
      INNER JOIN profiles ON users.id = profiles.user_id
      LEFT JOIN photos ON users.id = photos.user_id AND photos.is_primary = 1
      WHERE 1 = 1
    `;
    const params = [];
    if (gender) {
      sql += " AND users.gender = ?";
      params.push(gender);
    }
    if (district) {
      sql += " AND profiles.district = ?";
      params.push(district);
    }
    sql += " ORDER BY users.id DESC";
    const [rows] = await db.query(sql, params);
    return rows;
  },
  ["profile-list-v3"],
  { revalidate: 300, tags: ["public-profiles"] }
);

const getCachedDistricts = unstable_cache(
  async () => {
    const [rows] = await db.query(`
      SELECT DISTINCT district
      FROM profiles
      WHERE district IS NOT NULL
      AND district <> ''
      ORDER BY district
    `);
    return rows;
  },
  ["profile-districts-v1"],
  { revalidate: 3600, tags: ["public-profiles"] }
);

export async function getProfiles(filters = {}) {
  try {
    const gender = String(filters.gender || "").trim().slice(0, 30);
    const district = String(filters.district || "").trim().slice(0, 100);
    return await getCachedProfiles(gender, district);
  } catch (error) {
    console.error("getProfiles Error:", error.code || error.message);
    return [];
  }
}

export async function getProfileById(id) {
  const demoProfile = getDemoProfileById(id);
  if (demoProfile) {
    return demoProfile;
  }

  try {
    const [rows] = await db.query(
      `
      SELECT
        users.id,
        users.full_name AS user_full_name,
        users.gender,

        profiles.full_name,
        profiles.birth_date,
        profiles.birth_place,
        profiles.religion,
        profiles.profile_for,
        profiles.visibility,
        profiles.education,
        profiles.occupation,
        profiles.about_me,
        profiles.height,
        profiles.mother_tongue,
        profiles.annual_income,
        profiles.partner_preference,

        profiles.father_name,
        profiles.father_occupation,
        profiles.mother_name,

        profiles.mobile,
        profiles.email,
        profiles.address,

        profiles.brothers,
        profiles.sisters,
        profiles.maternal_uncle,
        profiles.relatives,

        profiles.kaka_name,
        profiles.mothe_baba,
        profiles.mavshi,
        profiles.aatemama,

        photos.image_url

      FROM users

      LEFT JOIN profiles
      ON users.id = profiles.user_id

      LEFT JOIN photos
      ON users.id = photos.user_id
      AND photos.is_primary = 1

      WHERE users.id = ?
      `,
      [id]
    );

    return rows[0] || null;
  } catch (error) {
    console.log(error);
    return null;
  }
}


export async function getInterestedInMe(
  userId
) {
  try {
    const [rows] = await db.query(
      `
      SELECT
        users.id,
        users.full_name,
        photos.image_url

      FROM likes

      INNER JOIN users
        ON likes.from_user_id = users.id

      LEFT JOIN profiles
        ON users.id = profiles.user_id

      LEFT JOIN photos
        ON users.id = photos.user_id
        AND photos.is_primary = 1

      WHERE likes.to_user_id = ?
        AND (
          profiles.visibility = 'public'
          OR EXISTS (
            SELECT 1 FROM contact_requests AS requests
            WHERE requests.status = 'accepted'
              AND ((requests.sender_id = users.id AND requests.receiver_id = ?)
                OR (requests.sender_id = ? AND requests.receiver_id = users.id))
          )
        )
        AND NOT EXISTS (
          SELECT 1 FROM user_blocks AS blocks
          WHERE (blocks.blocker_id = users.id AND blocks.blocked_id = ?)
             OR (blocks.blocker_id = ? AND blocks.blocked_id = users.id)
        )
      `,
      [userId, userId, userId, userId, userId]
    );

    return rows;
  } catch (error) {
    console.error(
      "getInterestedInMe Error:",
      error
    );

    return [];
  }
}

export async function getLikedProfileIds(
  userId
) {
  try {
    const [rows] =
      await db.query(
        `
        SELECT to_user_id
        FROM likes
        WHERE from_user_id = ?
        `,
        [userId]
      );

    return rows.map(
      (row) => row.to_user_id
    );
  } catch (error) {
    console.error(
      "getLikedProfileIds Error:",
      error
    );

    return [];
  }
}
export async function getDistricts() {
  try {
    return await getCachedDistricts();
  } catch (error) {
    console.error(error);
    return [];
  }
}
