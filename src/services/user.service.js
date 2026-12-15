import db from "@/lib/db";

export function hasActivePremium(user) {
  return Number(user?.is_premium) === 1 && Number(user?.premium_active ?? 1) === 1;
}

export async function isPremium(userId) {
  const [rows] = await db.query(
    "SELECT is_premium, (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active FROM users WHERE id = ?",
    [userId]
  );

  return hasActivePremium(rows[0]);
}

export async function getAllUsers(page = 1, limit = 10, search = "") {
  try {
    const safePage = Math.max(Number(page) || 1, 1);
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);

    const term = String(search).trim().slice(0, 100);
    const where = term ? "WHERE full_name LIKE ? OR email LIKE ? OR CAST(id AS CHAR) LIKE ?" : "";
    const values = term ? [`%${term}%`, `%${term}%`, `%${term}%`] : [];
    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total FROM users ${where}`,
      values
    );
    const total = Number(countRows[0]?.total || 0);
    const totalPages = Math.ceil(total / safeLimit);
    const currentPage = totalPages ? Math.min(safePage, totalPages) : 1;
    const offset = (currentPage - 1) * safeLimit;

    const [rows] = await db.query(
      `
      SELECT
        id,
        full_name,
        email,
        gender,
        role,
        is_premium,
        premium_expiry,
        (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active,
        created_at
      FROM users
      ${where}
      ORDER BY id DESC
      LIMIT ?
      OFFSET ?
      `,
      [...values, safeLimit, offset]
    );

    return {
      users: rows,
      total,
      totalPages,
      currentPage,
    };
  } catch (error) {
    console.error("getAllUsers Error:", error);

    return {
      users: [],
      total: 0,
      totalPages: 0,
      currentPage: 1,
    };
  }
}

export async function getAllProfiles(page = 1, limit = 10, search = "") {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.max(Number(limit) || 10, 1);
  const offset = (safePage - 1) * safeLimit;
  const searchTerm = `%${String(search).trim().slice(0, 100)}%`;
  const where = search.trim()
    ? "WHERE users.full_name LIKE ? OR users.email LIKE ? OR profiles.district LIKE ?"
    : "";
  const values = search.trim() ? [searchTerm, searchTerm, searchTerm] : [];

  try {
    const [rows] = await db.query(
      `SELECT users.id, users.full_name, users.email, users.gender,
              profiles.district, profiles.education, profiles.occupation,
              photos.image_url, users.created_at
       FROM users
       INNER JOIN profiles ON profiles.user_id = users.id
       LEFT JOIN photos ON photos.user_id = users.id AND photos.is_primary = 1
       ${where}
       ORDER BY users.id DESC
       LIMIT ? OFFSET ?`,
      [...values, safeLimit, offset]
    );
    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total
       FROM users INNER JOIN profiles ON profiles.user_id = users.id
       ${where}`,
      values
    );
    const total = Number(countRows[0]?.total || 0);

    return {
      profiles: rows,
      total,
      totalPages: Math.ceil(total / safeLimit),
      currentPage: safePage,
    };
  } catch (error) {
    console.error("getAllProfiles Error:", error.code || error.message);
    return { profiles: [], total: 0, totalPages: 0, currentPage: safePage };
  }
}

export async function getPremiumUsers(page = 1, limit = 10) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.max(Number(limit) || 10, 1);
  const offset = (safePage - 1) * safeLimit;

  try {
    const [rows] = await db.query(
      `SELECT id, full_name, email, premium_expiry, created_at
       FROM users WHERE is_premium = 1
       ORDER BY premium_expiry DESC, id DESC LIMIT ? OFFSET ?`,
      [safeLimit, offset]
    );
    const [countRows] = await db.query(
      "SELECT COUNT(*) AS total FROM users WHERE is_premium = 1"
    );
    const total = Number(countRows[0]?.total || 0);

    return {
      users: rows,
      total,
      totalPages: Math.ceil(total / safeLimit),
      currentPage: safePage,
    };
  } catch (error) {
    console.error("getPremiumUsers Error:", error.code || error.message);
    return { users: [], total: 0, totalPages: 0, currentPage: safePage };
  }
}

export async function getAdminAccountSummary() {
  try {
    const [rows] = await db.query(
      `SELECT COUNT(*) AS totalUsers,
              SUM(CASE WHEN is_premium = 1 AND (premium_expiry IS NULL OR premium_expiry >= NOW()) THEN 1 ELSE 0 END) AS premiumUsers
       FROM users`
    );
    return {
      totalUsers: Number(rows[0]?.totalUsers || 0),
      premiumUsers: Number(rows[0]?.premiumUsers || 0),
    };
  } catch (error) {
    console.error("getAdminAccountSummary Error:", error.code || error.message);
    return { totalUsers: 0, premiumUsers: 0 };
  }
}
