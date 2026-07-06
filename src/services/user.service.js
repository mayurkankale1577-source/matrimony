import db from "@/lib/db";

export async function isPremium(userId) {
  const [rows] = await db.query(
    "SELECT is_premium FROM users WHERE id = ?",
    [userId]
  );

  return rows[0]?.is_premium === 1;
}

export async function getAllUsers(page = 1, limit = 10) {
  try {
    const safePage = Math.max(Number(page) || 1, 1);
    const safeLimit = Math.max(Number(limit) || 10, 1);

    const offset = (safePage - 1) * safeLimit;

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
        created_at
      FROM users
      ORDER BY id DESC
      LIMIT ?
      OFFSET ?
      `,
      [safeLimit, offset]
    );

    const [countRows] = await db.query(`
      SELECT COUNT(*) AS total
      FROM users
    `);

    const total = Number(countRows[0].total);

    return {
      users: rows,
      total,
      totalPages: Math.ceil(total / safeLimit),
      currentPage: safePage,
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