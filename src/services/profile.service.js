import db from "@/lib/db";
import { getDemoProfileById } from "@/lib/demo-profiles";

export async function getProfiles(filters = {}) {
  try {
    let sql = `
      SELECT
        users.id,
        users.full_name,
        users.gender,
        profiles.birth_place,
        profiles.district,
        profiles.occupation,
        profiles.education,
        photos.image_url

      FROM users

      INNER JOIN profiles
        ON users.id = profiles.user_id

      LEFT JOIN photos
        ON users.id = photos.user_id
        AND photos.is_primary = 1

      WHERE 1=1
    `;

    const params = [];

    if (filters.gender) {
      sql += ` AND users.gender = ?`;
      params.push(filters.gender);
    }

     

    if (filters.district) {
      sql += ` AND profiles.district = ?`;
      params.push(filters.district);
    }

    sql += ` ORDER BY users.id DESC`;

    const [rows] = await db.query(sql, params);

    return rows;
  } catch (error) {
    console.error("getProfiles Error:", error);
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
      `,
      [userId]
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
    const [rows] = await db.query(`
      SELECT DISTINCT district
      FROM profiles
      WHERE district IS NOT NULL
      AND district <> ''
      ORDER BY district
    `);

    return rows;
  } catch (error) {
    console.error(error);
    return [];
  }
}
