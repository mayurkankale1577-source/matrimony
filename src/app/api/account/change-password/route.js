import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { verifyToken } from "@/lib/auth";

export async function POST(request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const user = token ? verifyToken(token) : null;

  if (!user) {
    return NextResponse.json({ message: "Please sign in again." }, { status: 401 });
  }
  if (user.isDemo || !Number.isSafeInteger(Number(user.id))) {
    return NextResponse.json(
      { message: "Password changes are unavailable for the review demo account." },
      { status: 403 }
    );
  }

  try {
    const { currentPassword, newPassword, confirmPassword } = await request.json();
    if (![currentPassword, newPassword, confirmPassword].every((value) => typeof value === "string" && value.length > 0)) {
      return NextResponse.json({ message: "Complete all password fields." }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json({ message: "New password must be at least 8 characters." }, { status: 400 });
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json({ message: "New password and confirmation do not match." }, { status: 400 });
    }
    if (newPassword === currentPassword) {
      return NextResponse.json({ message: "Choose a password different from the current one." }, { status: 400 });
    }

    const [rows] = await db.query("SELECT password FROM users WHERE id = ? LIMIT 1", [user.id]);
    if (!rows.length || !(await bcrypt.compare(currentPassword, rows[0].password))) {
      return NextResponse.json({ message: "Current password is incorrect." }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.query("UPDATE users SET password = ? WHERE id = ?", [passwordHash, user.id]);

    return NextResponse.json({ success: true, message: "Password changed successfully." });
  } catch (error) {
    console.error("Change password failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not change password right now." }, { status: 500 });
  }
}
