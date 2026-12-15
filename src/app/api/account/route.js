import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import cloudinary from "@/lib/cloudinary";

const RELATED_COLUMNS = {
  interests: ["user_id", "from_user_id", "to_user_id", "sender_id", "receiver_id"],
  likes: ["user_id", "from_user_id", "to_user_id"],
  messages: ["user_id", "sender_id", "receiver_id"],
  photos: ["user_id"],
  profiles: ["user_id"],
  profile_downloads: ["user_id", "downloader_id", "downloaded_by", "downloaded_user_id", "from_user_id", "to_user_id"],
  notifications: ["user_id"],
  push_subscriptions: ["user_id"],
  password_reset_tokens: ["user_id"],
  contact_requests: ["sender_id", "receiver_id"],
  user_blocks: ["blocker_id", "blocked_id"],
};

function cloudinaryPublicId(imageUrl) {
  try {
    const url = new URL(imageUrl);
    if (url.hostname !== "res.cloudinary.com") return null;
    const marker = "/image/upload/";
    const markerIndex = url.pathname.indexOf(marker);
    if (markerIndex < 0) return null;
    const parts = url.pathname.slice(markerIndex + marker.length).split("/").filter(Boolean);
    const versionIndex = parts.findIndex((part) => /^v\d+$/.test(part));
    if (versionIndex >= 0) parts.splice(0, versionIndex + 1);
    if (!parts.length) return null;
    const last = parts.length - 1;
    parts[last] = parts[last].replace(/\.[a-z0-9]+$/i, "");
    const publicId = parts.join("/");
    return publicId.startsWith("matrimony/") ? publicId : null;
  } catch {
    return null;
  }
}

export async function DELETE(request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  let originHost = "";
  try {
    originHost = origin ? new URL(origin).host : "";
  } catch {}
  if (!host || !originHost || originHost.toLowerCase() !== host.toLowerCase()) {
    return NextResponse.json({ message: "Request origin could not be verified." }, { status: 403 });
  }

  const token = (await cookies()).get("token")?.value;
  const user = token ? verifyToken(token) : null;
  if (!user) return NextResponse.json({ message: "Please sign in again." }, { status: 401 });
  if (user.isDemo) return NextResponse.json({ message: "Demo accounts cannot be deleted." }, { status: 403 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Please confirm your password and type DELETE." }, { status: 400 });
  }
  if (body.confirmation !== "DELETE" || typeof body.password !== "string" || !body.password) {
    return NextResponse.json({ message: "Enter your password and type DELETE to confirm." }, { status: 400 });
  }

  try {
    const [users] = await db.query("SELECT id, email, password, role FROM users WHERE id = ? LIMIT 1", [user.id]);
    const account = users[0];
    if (!account) return NextResponse.json({ message: "Account not found." }, { status: 404 });
    if (!(await bcrypt.compare(body.password, account.password))) {
      return NextResponse.json({ message: "Password is incorrect." }, { status: 401 });
    }

    if (account.role === "admin") {
      const [admins] = await db.query("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'");
      if (Number(admins[0]?.total || 0) <= 1) {
        return NextResponse.json({ message: "Add another admin before deleting the last admin account." }, { status: 409 });
      }
    }

    const [profiles] = await db.query("SELECT id FROM profiles WHERE user_id = ?", [user.id]);
    const profileIds = profiles.map((row) => Number(row.id)).filter(Number.isSafeInteger);
    const [photos] = await db.query("SELECT image_url FROM photos WHERE user_id = ?", [user.id]);
    const tableNames = Object.keys(RELATED_COLUMNS);
    const [schemaRows] = await db.query(
      `SELECT TABLE_NAME, COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (${tableNames.map(() => "?").join(",")})`,
      [process.env.DB_NAME, ...tableNames]
    );
    const columnsByTable = new Map();
    for (const row of schemaRows) {
      if (!columnsByTable.has(row.TABLE_NAME)) columnsByTable.set(row.TABLE_NAME, new Set());
      columnsByTable.get(row.TABLE_NAME).add(row.COLUMN_NAME);
    }

    for (const [table, candidates] of Object.entries(RELATED_COLUMNS)) {
      const columns = columnsByTable.get(table);
      if (!columns) continue;
      for (const column of candidates) {
        if (columns.has(column)) await db.query(`DELETE FROM \`${table}\` WHERE \`${column}\` = ?`, [user.id]);
      }
      if (table === "profile_downloads" && profileIds.length) {
        for (const column of ["profile_id", "downloaded_profile_id", "target_profile_id"]) {
          if (columns.has(column)) await db.query(`DELETE FROM profile_downloads WHERE \`${column}\` IN (?)`, [profileIds]);
        }
      }
    }

    const notificationColumns = columnsByTable.get("notifications");
    if (notificationColumns?.has("type") && notificationColumns.has("href")) {
      await db.query("DELETE FROM notifications WHERE type = 'new_profile' AND href = ?", [`/profile/${user.id}`]);
    }

    await db.query("DELETE FROM users WHERE id = ?", [user.id]);
    revalidateTag("public-profiles", { expire: 0 });

    const publicIds = [...new Set(photos.map((photo) => cloudinaryPublicId(photo.image_url)).filter(Boolean))];
    const cleanup = await Promise.allSettled(
      publicIds.map((publicId) => cloudinary.uploader.destroy(publicId, { resource_type: "image" }))
    );
    const imageCleanupWarning = cleanup.some((result) => result.status === "rejected");
    const response = NextResponse.json({
      success: true,
      message: imageCleanupWarning
        ? "Account and data deleted. Some hosted photos could not be removed automatically."
        : "Account and associated data permanently deleted.",
      imageCleanupWarning,
    });
    response.cookies.set("token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("Account deletion failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not delete the account. Please contact support." }, { status: 500 });
  }
}
