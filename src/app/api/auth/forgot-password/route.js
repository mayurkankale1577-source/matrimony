import { randomBytes, createHash } from "node:crypto";
import { NextResponse } from "next/server";
import db from "@/lib/db";
import {
  passwordResetEmailIsConfigured,
  sendPasswordResetEmail,
} from "@/lib/password-reset-email";

const GENERIC_MESSAGE = "If an account exists for this email, a reset link will be sent shortly.";

export async function POST(request) {
  try {
    const { email } = await request.json();
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json({ message: "Enter a valid email address." }, { status: 400 });
    }
    if (!passwordResetEmailIsConfigured()) {
      return NextResponse.json(
        { message: "Password reset email is not configured yet. Please contact support." },
        { status: 503 }
      );
    }

    const [users] = await db.query(
      "SELECT id, email, full_name FROM users WHERE email = ? LIMIT 1",
      [normalizedEmail]
    );
    if (!users.length) return NextResponse.json({ message: GENERIC_MESSAGE });

    const user = users[0];
    const [recentRequests] = await db.query(
      `SELECT created_at FROM password_reset_tokens
       WHERE user_id = ? ORDER BY id DESC LIMIT 1`,
      [user.id]
    );
    if (recentRequests[0]) {
      const lastRequest = new Date(recentRequests[0].created_at).getTime();
      if (Number.isFinite(lastRequest) && Date.now() - lastRequest < 60_000) {
        return NextResponse.json({ message: GENERIC_MESSAGE });
      }
    }

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    await db.query(
      "DELETE FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL",
      [user.id]
    );
    await db.query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))`,
      [user.id, tokenHash]
    );

    const configuredBaseUrl = process.env.APP_BASE_URL;
    const baseUrl = configuredBaseUrl || new URL(request.url).origin;
    const parsedBaseUrl = new URL(baseUrl);
    if (process.env.NODE_ENV === "production" && parsedBaseUrl.protocol !== "https:") {
      throw new Error("APP_BASE_URL must use HTTPS in production.");
    }
    const resetUrl = new URL("/reset-password", parsedBaseUrl);
    resetUrl.searchParams.set("token", rawToken);

    try {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.full_name,
        resetUrl: resetUrl.toString(),
      });
    } catch (error) {
      await db.query("DELETE FROM password_reset_tokens WHERE token_hash = ?", [tokenHash]);
      console.error("Password reset email delivery failed:", error.code || error.message);
      return NextResponse.json(
        { message: "We could not send the reset email. Please try again later." },
        { status: 503 }
      );
    }

    return NextResponse.json({ message: GENERIC_MESSAGE });
  } catch (error) {
    console.error("Forgot password request failed:", error.code || error.message);
    return NextResponse.json(
      { message: "Password reset is temporarily unavailable." },
      { status: 500 }
    );
  }
}
