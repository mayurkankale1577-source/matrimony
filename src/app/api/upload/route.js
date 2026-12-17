import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { hasActivePremium } from "@/services/user.service";
import cloudinary from "@/lib/cloudinary";
import { getProfileUploadOptions } from "@/lib/profile-image";

export async function POST(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    let user;
    try {
      user = verifyToken(token);
    } catch {
      return NextResponse.json({ message: "Please sign in again." }, { status: 401 });
    }
    if (user.isDemo) {
      return NextResponse.json({ message: "Demo profiles cannot upload photos." }, { status: 403 });
    }

    const [premiumRows] = await db.query(
      "SELECT is_premium, (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active FROM users WHERE id = ? LIMIT 1",
      [user.id]
    );
    if (!hasActivePremium(premiumRows[0])) {
      return NextResponse.json({ message: "फोटो अपलोड करण्यासाठी Premium सदस्यत्व आवश्यक आहे." }, { status: 403 });
    }

    const body = await req.json();
    if (!body.image || typeof body.image !== "string") {
      return NextResponse.json({ message: "An image is required." }, { status: 400 });
    }
    if (body.image.length > 21 * 1024 * 1024) {
      return NextResponse.json({ message: "फोटोचा आकार 15 MB पेक्षा कमी असावा." }, { status: 413 });
    }
    if (!/^data:image\/(?:jpeg|png|webp|avif);base64,/i.test(body.image)) {
      return NextResponse.json({ message: "कृपया JPEG, PNG, WebP किंवा AVIF image निवडा." }, { status: 400 });
    }

    const result = await cloudinary.uploader.upload(
      body.image,
      getProfileUploadOptions()
    );

    return NextResponse.json({
      success: true,
      url: result.secure_url,
    });
  } catch (error) {
    console.log(error);

    return NextResponse.json(
      { message: "Upload Failed" },
      { status: 500 }
    );
  }
}
