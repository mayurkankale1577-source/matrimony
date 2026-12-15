import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import db from "@/lib/db";
import cloudinary from "@/lib/cloudinary";
import { getCurrentAdmin } from "@/lib/admin-auth";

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

function getCloudinaryPublicId(imageUrl) {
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

export async function DELETE(request, { params }) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  let originHost = "";
  try {
    originHost = origin ? new URL(origin).host : "";
  } catch {
    originHost = "";
  }
  if (!host || !originHost || originHost.toLowerCase() !== host.toLowerCase()) {
    return NextResponse.json({ message: "Request origin could not be verified." }, { status: 403 });
  }

  let admin;
  try {
    admin = await getCurrentAdmin();
  } catch (error) {
    console.error("Admin delete authorization failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not verify admin access." }, { status: 503 });
  }
  if (!admin) return NextResponse.json({ message: "Admin access required." }, { status: 403 });

  const { id: rawId } = await params;
  const userId = Number(rawId);
  if (!Number.isSafeInteger(userId) || userId < 1) {
    return NextResponse.json({ message: "Invalid user ID." }, { status: 400 });
  }
  if (userId === admin.id) {
    return NextResponse.json({ message: "You cannot delete your own admin account." }, { status: 400 });
  }

  try {
    const [users] = await db.query("SELECT id, role FROM users WHERE id = ? LIMIT 1", [userId]);
    if (!users.length) return NextResponse.json({ message: "User not found." }, { status: 404 });
    if (users[0].role === "admin") {
      return NextResponse.json({ message: "Admin accounts cannot be deleted from this page." }, { status: 403 });
    }

    const [profileRows] = await db.query("SELECT id FROM profiles WHERE user_id = ?", [userId]);
    const profileIds = profileRows.map((row) => Number(row.id)).filter(Number.isSafeInteger);
    const [photos] = await db.query("SELECT image_url FROM photos WHERE user_id = ?", [userId]);

    const [schemaRows] = await db.query(
      `SELECT TABLE_NAME, COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (${Object.keys(RELATED_COLUMNS).map(() => "?").join(",")})`,
      [process.env.DB_NAME, ...Object.keys(RELATED_COLUMNS)]
    );
    const availableColumns = new Map();
    for (const row of schemaRows) {
      if (!availableColumns.has(row.TABLE_NAME)) availableColumns.set(row.TABLE_NAME, new Set());
      availableColumns.get(row.TABLE_NAME).add(row.COLUMN_NAME);
    }

    for (const [table, candidates] of Object.entries(RELATED_COLUMNS)) {
      const columns = availableColumns.get(table);
      if (!columns) continue;
      for (const column of candidates) {
        if (!columns.has(column)) continue;
        await db.query(`DELETE FROM \`${table}\` WHERE \`${column}\` = ?`, [userId]);
      }
      if (table === "profile_downloads" && profileIds.length) {
        for (const column of ["profile_id", "downloaded_profile_id", "target_profile_id"]) {
          if (columns.has(column)) {
            await db.query(`DELETE FROM \`${table}\` WHERE \`${column}\` IN (?)`, [profileIds]);
          }
        }
      }
    }

    // Remove announcements sent to other members as well as this user's own notifications.
    const notificationColumns = availableColumns.get("notifications");
    if (notificationColumns?.has("type") && notificationColumns.has("href")) {
      await db.query(
        "DELETE FROM notifications WHERE type = 'new_profile' AND href = ?",
        [`/profile/${userId}`]
      );
    }
    await db.query("DELETE FROM users WHERE id = ?", [userId]);
    revalidateTag("public-profiles", { expire: 0 });

    const publicIds = [...new Set(photos.map((photo) => getCloudinaryPublicId(photo.image_url)).filter(Boolean))];
    const cleanup = await Promise.allSettled(
      publicIds.map((publicId) => cloudinary.uploader.destroy(publicId, { resource_type: "image" }))
    );
    const failedImageCleanup = cleanup.filter((result) => result.status === "rejected").length;

    return NextResponse.json({
      success: true,
      message: failedImageCleanup
        ? "User deleted. Some hosted photos could not be removed automatically."
        : "User and related data deleted.",
      imageCleanupWarning: failedImageCleanup > 0,
    });
  } catch (error) {
    console.error("Admin user deletion failed:", error.code || error.message);
    return NextResponse.json({ message: "Could not delete the user. Check the database setup and try again." }, { status: 500 });
  }
}
