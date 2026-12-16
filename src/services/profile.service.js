import db from "@/lib/db";
import { getDemoProfileById } from "@/lib/demo-profiles";
import { unstable_cache } from "next/cache";

const DATABASE_CONNECTION_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EHOSTUNREACH",
  "ETIMEDOUT",
  "PROTOCOL_CONNECTION_LOST",
  "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR",
  "ER_ACCESS_DENIED_ERROR",
]);

async function getProfileListColumnSets() {
  const [columns] = await db.query(
    `SELECT TABLE_NAME, COLUMN_NAME
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME IN ('profiles', 'photos', 'users')`
  );
  const sets = {
    profiles: new Set(),
    photos: new Set(),
    users: new Set(),
  };
  for (const column of columns) {
    const tableKey = String(column.TABLE_NAME || "").toLowerCase();
    if (sets[tableKey]) sets[tableKey].add(String(column.COLUMN_NAME).toLowerCase());
  }
  return sets;
}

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
      WHERE LOWER(COALESCE(users.role, 'user')) <> 'admin'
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
  ["profile-list-v4"],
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

export async function getProfilesPage(filters = {}, { page = 1, pageSize = 9, excludeUserId = null } = {}) {
  const safePage = Math.min(100_000, Math.max(1, Number.parseInt(page, 10) || 1));
  const safePageSize = Math.min(24, Math.max(1, Number.parseInt(pageSize, 10) || 9));
  const gender = String(filters.gender || "").trim().toLowerCase().slice(0, 30);
  const district = String(filters.district || "").trim().slice(0, 100);
  const offset = (safePage - 1) * safePageSize;

  async function queryPage({ profileColumns, photoColumns, userColumns, filterBlockedMembers }) {
    const profileField = (name) => profileColumns.has(name) ? `profiles.${name}` : `NULL AS ${name}`;
    const visibilityField = profileColumns.has("visibility") ? "profiles.visibility" : "'public' AS visibility";
    const profileForField = profileColumns.has("profile_for") ? "profiles.profile_for" : "'self' AS profile_for";
    const imageField = photoColumns.has("image_url") && photoColumns.has("user_id")
      ? `(SELECT profile_photo.image_url FROM photos AS profile_photo WHERE profile_photo.user_id = users.id${photoColumns.has("is_primary") ? " AND profile_photo.is_primary = 1" : ""}${photoColumns.has("id") ? " ORDER BY profile_photo.id DESC" : ""} LIMIT 1) AS image_url`
      : "NULL AS image_url";
    let sql = `
      SELECT
        users.id,
        users.full_name,
        ${userColumns.has("gender") ? "users.gender" : "NULL AS gender"},
        ${profileField("birth_place")},
        ${profileField("district")},
        ${profileField("occupation")},
        ${profileField("education")},
        ${visibilityField},
        ${profileForField},
        ${imageField}
      FROM users
      INNER JOIN profiles ON users.id = profiles.user_id
      WHERE 1 = 1
    `;
    const params = [];
    if (userColumns.has("role")) {
      sql += " AND LOWER(COALESCE(users.role, 'user')) <> 'admin'";
    }
    if (gender) {
      if (userColumns.has("gender")) {
        sql += " AND LOWER(users.gender) = ?";
        params.push(gender);
      } else {
        sql += " AND 1 = 0";
      }
    }
    if (district) {
      sql += profileColumns.has("district") ? " AND profiles.district = ?" : " AND 1 = 0";
      if (profileColumns.has("district")) params.push(district);
    }
    if (filterBlockedMembers && excludeUserId) {
      sql += ` AND NOT EXISTS (
        SELECT 1 FROM user_blocks AS blocked
        WHERE (blocked.blocker_id = ? AND blocked.blocked_id = users.id)
           OR (blocked.blocker_id = users.id AND blocked.blocked_id = ?)
      )`;
      params.push(excludeUserId, excludeUserId);
    }
    sql += " ORDER BY users.id DESC LIMIT ? OFFSET ?";
    params.push(safePageSize + 1, offset);

    const [rows] = await db.query(sql, params);
    return rows;
  }

  let rows;
  try {
    const columnSets = await getProfileListColumnSets();
    rows = await queryPage({
      filterBlockedMembers: Boolean(excludeUserId),
      profileColumns: columnSets.profiles,
      photoColumns: columnSets.photos,
      userColumns: columnSets.users,
    });
  } catch (error) {
    // Keep profile browsing available on databases that have not yet had the block migration applied.
    if (excludeUserId && ["ER_NO_SUCH_TABLE", "ER_BAD_TABLE_ERROR"].includes(error.code)) {
      try {
        const columnSets = await getProfileListColumnSets();
        rows = await queryPage({
          filterBlockedMembers: false,
          profileColumns: columnSets.profiles,
          photoColumns: columnSets.photos,
          userColumns: columnSets.users,
        });
      } catch (fallbackError) {
        console.error("getProfilesPage fallback Error:", fallbackError.code || fallbackError.message);
        if (DATABASE_CONNECTION_ERROR_CODES.has(fallbackError.code)) {
          return { profiles: [], hasMore: false, databaseAvailable: false };
        }
        throw fallbackError;
      }
    } else {
      console.error("getProfilesPage Error:", error.code || error.message);
      if (DATABASE_CONNECTION_ERROR_CODES.has(error.code)) {
        return { profiles: [], hasMore: false, databaseAvailable: false };
      }
      throw error;
    }
  }

  return {
    profiles: rows.slice(0, safePageSize),
    hasMore: rows.length > safePageSize,
    databaseAvailable: true,
  };
}

export async function getProfileById(id) {
  const demoProfile = getDemoProfileById(id);
  if (demoProfile) {
    return demoProfile;
  }

  try {
    const [customFieldColumns] = await db.query("SHOW COLUMNS FROM profiles LIKE 'custom_fields'");
    const customFieldsSelect = customFieldColumns.length
      ? "profiles.custom_fields"
      : "NULL AS custom_fields";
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
        ${customFieldsSelect},

        photos.image_url

      FROM users

      LEFT JOIN profiles
      ON users.id = profiles.user_id

      LEFT JOIN photos
      ON users.id = photos.user_id
      AND photos.is_primary = 1

      WHERE users.id = ?
        AND LOWER(COALESCE(users.role, 'user')) <> 'admin'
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
