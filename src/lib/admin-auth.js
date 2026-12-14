import { cookies } from "next/headers";
import db from "@/lib/db";
import { verifyToken } from "@/lib/auth";

export async function getCurrentAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const claims = token ? verifyToken(token) : null;
  const userId = Number(claims?.id);

  if (
    !claims ||
    claims.isDemo ||
    claims.role !== "admin" ||
    !Number.isSafeInteger(userId) ||
    userId < 1
  ) {
    return null;
  }

  const [rows] = await db.query("SELECT id, role FROM users WHERE id = ? LIMIT 1", [userId]);
  if (!rows.length || rows[0].role !== "admin") return null;

  return { ...claims, id: userId, role: rows[0].role };
}
