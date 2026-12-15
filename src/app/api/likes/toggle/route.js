import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { getContactState } from "@/lib/contact-access";

export async function POST(
  request
) {
  try {
    const cookieStore =
      await cookies();

    const token =
      cookieStore.get(
        "token"
      )?.value;

    if (!token) {
      return NextResponse.json({
        success: false,
      });
    }

    const user =
      verifyToken(token);

    if (!user) {
      return NextResponse.json({ success: false, message: "Please sign in again." }, { status: 401 });
    }
    if (user.isDemo) {
      return NextResponse.json({ success: false, message: "Likes are not saved in the review demo." }, { status: 403 });
    }

    const {
      to_user_id,
    } = await request.json();
    const targetId = Number(to_user_id);
    if (!Number.isSafeInteger(targetId) || targetId < 1 || targetId === Number(user.id)) {
      return NextResponse.json({ success: false, message: "Choose a valid profile." }, { status: 400 });
    }
    const [targetProfiles] = await db.query("SELECT visibility FROM profiles WHERE user_id = ? LIMIT 1", [targetId]);
    if (!targetProfiles.length) return NextResponse.json({ success: false, message: "Profile not found." }, { status: 404 });
    const contactState = await getContactState(user.id, targetId);
    if (contactState.blocked) return NextResponse.json({ success: false, message: "This profile is unavailable." }, { status: 403 });
    if (targetProfiles[0].visibility === "private" && contactState.requestStatus !== "accepted") {
      return NextResponse.json({ success: false, message: "Send a contact request before showing interest." }, { status: 403 });
    }

    const [existing] =
      await db.query(
        `
        SELECT id
        FROM likes
        WHERE from_user_id = ?
        AND to_user_id = ?
      `,
        [
          user.id,
          targetId,
        ]
      );

    if (
      existing.length > 0
    ) {
      await db.query(
        `
        DELETE FROM likes
        WHERE from_user_id = ?
        AND to_user_id = ?
      `,
        [
          user.id,
          targetId,
        ]
      );

      return NextResponse.json({
        success: true,
        liked: false,
      });
    }

    await db.query(
      `
      INSERT INTO likes
      (
        from_user_id,
        to_user_id
      )
      VALUES (?, ?)
    `,
      [
        user.id,
          targetId,
      ]
    );

    return NextResponse.json({
      success: true,
      liked: true,
    });
  } catch (error) {
    console.error("Toggle like failed:", error.code || error.message);

    return NextResponse.json(
      { success: false, message: "Likes are temporarily unavailable. Please try again later." },
      { status: 503 }
    );
  }
}
