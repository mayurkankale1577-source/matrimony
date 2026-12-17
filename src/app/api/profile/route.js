import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";

import db from "@/lib/db";
import cloudinary from "@/lib/cloudinary";
import { notifyNewProfile } from "@/lib/notifications";
import { hasActivePremium } from "@/services/user.service";
import { getCloudinaryProfilePublicId, getProfileUploadOptions } from "@/lib/profile-image";

export async function POST(request) {
  try {
    const formData = await request.formData();

    const full_name = formData.get("full_name");
    const gender = formData.get("gender");
    const age = formData.get("age");
    const city = formData.get("city");
    const religion = String(formData.get("religion") || "").trim();
    if (religion && !["Maratha Patil", "Deshmukh"].includes(religion)) {
      return NextResponse.json({ message: "कृपया दिलेल्या पर्यायांपैकी जात निवडा." }, { status: 400 });
    }
    const visibility = String(formData.get("visibility") || "public");
    if (!["public", "private"].includes(visibility)) {
      return NextResponse.json({ message: "Invalid profile visibility." }, { status: 400 });
    }
    const education = formData.get("education");
    const occupation = formData.get("occupation");
    const about_me = formData.get("about_me");

    const photo = formData.get("photo");
    if (photo && typeof photo !== "string" && photo.size > 15 * 1024 * 1024) {
      return NextResponse.json({ message: "फोटो 15 MB पेक्षा लहान असावा." }, { status: 413 });
    }
    if (photo && typeof photo !== "string" && photo.size > 0 && !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(photo.type)) {
      return NextResponse.json({ message: "कृपया JPEG, PNG, WebP किंवा AVIF image निवडा." }, { status: 400 });
    }

    const cookieStore = await cookies();

    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const userId = decoded.id;

    if (photo && photo.size > 0) {
      const [premiumRows] = await db.query(
        "SELECT is_premium, (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active FROM users WHERE id = ? LIMIT 1",
        [userId]
      );
      if (!hasActivePremium(premiumRows[0])) {
        return NextResponse.json(
          { message: "फोटो अपलोड करण्यासाठी Premium सदस्यत्व आवश्यक आहे." },
          { status: 403 }
        );
      }
    }

    await db.query(
      `
      INSERT INTO profiles
      (
        user_id,
        age,
        city,
        religion,
        education,
        occupation,
        about_me,
        visibility
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
      age = VALUES(age),
      city = VALUES(city),
      religion = VALUES(religion),
      education = VALUES(education),
      occupation = VALUES(occupation),
      about_me = VALUES(about_me),
      visibility = VALUES(visibility)
      `,
      [
        userId,
        age,
        city,
        religion,
        education,
        occupation,
        about_me,
        visibility,
      ]
    );

    await db.query(
      `
      UPDATE users
      SET
      full_name = ?,
      gender = ?
      WHERE id = ?
      `,
      [full_name, gender, userId]
    );

    if (photo && photo.size > 0) {
      const bytes = await photo.arrayBuffer();

      const buffer = Buffer.from(bytes);

      const uploadResult = await new Promise(
        (resolve, reject) => {
          cloudinary.uploader
            .upload_stream(
              getProfileUploadOptions(),
              (error, result) => {
                if (error) reject(error);
                else resolve(result);
              }
            )
            .end(buffer);
        }
      );

      const [oldPhotos] = await db.query("SELECT image_url FROM photos WHERE user_id = ?", [userId]);
      if (oldPhotos.length) {
        await db.query("UPDATE photos SET image_url = ?, is_primary = 1 WHERE user_id = ?", [uploadResult.secure_url, userId]);
        await Promise.allSettled(oldPhotos.map((photoRow) => {
          const publicId = getCloudinaryProfilePublicId(photoRow.image_url);
          return publicId ? cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true }) : Promise.resolve();
        }));
      } else {
        await db.query(
          `INSERT INTO photos (user_id, image_url, is_primary) VALUES (?, ?, 1)`,
          [userId, uploadResult.secure_url]
        );
      }
    }

    await notifyNewProfile(userId, full_name).catch((error) => {
      console.error("New profile notification failed:", error.code || error.message);
    });
    revalidateTag("public-profiles", { expire: 0 });

    return NextResponse.json({
      success: true,
      message: "Profile Saved Successfully",
    });
  } catch (error) {
    console.log(error);

    return NextResponse.json(
      {
        message: "Server Error",
      },
      {
        status: 500,
      }
    );
  }
}
