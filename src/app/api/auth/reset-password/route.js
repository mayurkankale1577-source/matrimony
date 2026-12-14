import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";

export async function POST(request) {
  try {
    const { token, newPassword, confirmPassword } = await request.json();
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json({ message: "This reset link is invalid or expired." }, { status: 400 });
    }
    if (typeof newPassword !== "string" || typeof confirmPassword !== "string") {
      return NextResponse.json({ message: "Complete both password fields." }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json({ message: "Password must be at least 8 characters." }, { status: 400 });
    }
    if (Buffer.byteLength(newPassword, "utf8") > 72) {
      return NextResponse.json({ message: "Password must be 72 bytes or fewer." }, { status: 400 });
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json({ message: "Passwords do not match." }, { status: 400 });
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");
    const [tokens] = await db.query(
      `SELECT id, user_id FROM password_reset_tokens
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() LIMIT 1`,
      [tokenHash]
    );
    if (!tokens.length) {
      return NextResponse.json({ message: "This reset link is invalid or expired." }, { status: 400 });
    }

    const reset = tokens[0];
    const [consumeResult] = await db.query(
      `UPDATE password_reset_tokens SET used_at = NOW()
       WHERE id = ? AND used_at IS NULL AND expires_at > NOW()`,
      [reset.id]
    );
    if (consumeResult.affectedRows !== 1) {
      return NextResponse.json({ message: "This reset link has already been used or expired." }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.query("UPDATE users SET password = ? WHERE id = ?", [passwordHash, reset.user_id]);
    await db.query(
      "DELETE FROM password_reset_tokens WHERE user_id = ? AND id <> ?",
      [reset.user_id, reset.id]
    );

    return NextResponse.json({ success: true, message: "Password reset successfully. You can now sign in." });
  } catch (error) {
    console.error("Password reset failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not reset the password right now." }, { status: 500 });
  }
}
