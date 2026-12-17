import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import cloudinary from "@/lib/cloudinary";
import { notifyNewProfile } from "@/lib/notifications";
import { PROFILE_FOR_VALUES } from "@/lib/profile-for";
import { normalizeCustomProfileFields } from "@/lib/custom-profile-fields";
import { hasActivePremium } from "@/services/user.service";
import { getCanonicalDistrict } from "@/lib/maharashtra-districts";
import { getCloudinaryProfilePublicId, getProfileUploadOptions } from "@/lib/profile-image";

export async function PUT(request) {
  try {
    const cookieStore = await cookies();

    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    let user;

    try {
      user = verifyToken(token);
    } catch (error) {
      return NextResponse.json(
        {
          message: "Invalid Token",
        },
        {
          status: 401,
        }
      );
    }

    let formData;

    try {
      formData = await request.formData();
    } catch (error) {
      return NextResponse.json(
        {
          message: "Invalid Form Data",
        },
        {
          status: 400,
        }
      );
    }

    const full_name = String(formData.get("full_name") || "").trim();
    const gender = String(formData.get("gender") || "").trim().toLowerCase();
    if (!full_name) {
      return NextResponse.json({ message: "कृपया पूर्ण नाव लिहा." }, { status: 400 });
    }
    if (gender && !["male", "female"].includes(gender)) {
      return NextResponse.json({ message: "कृपया योग्य लिंग निवडा." }, { status: 400 });
    }

    const birth_date = formData.get("birth_date") || null;

    const birth_place = formData.get("birth_place");
    const submittedDistrict = String(formData.get("district") || "").trim();
    const district = submittedDistrict ? getCanonicalDistrict(submittedDistrict) : "";
    if (submittedDistrict && !district) {
      return NextResponse.json({ message: "कृपया यादीतील जिल्हा निवडा." }, { status: 400 });
    }

    const religion = String(formData.get("religion") || "").trim();
    if (religion && !["Maratha Patil", "Deshmukh"].includes(religion)) {
      return NextResponse.json({ message: "कृपया दिलेल्या पर्यायांपैकी जात निवडा." }, { status: 400 });
    }

    const education = formData.get("education");

    const occupation = formData.get("occupation");

    const about_me = formData.get("about_me");

    const height = formData.get("height");

    const mother_tongue = formData.get("mother_tongue");

    const annual_income = formData.get("annual_income");

    const partner_preference = formData.get("partner_preference");

    const removePhoto = formData.get("removePhoto") === "true";

    const photo = formData.get("photo");
    if (photo && typeof photo !== "string" && photo.size > 15 * 1024 * 1024) {
      return NextResponse.json({ message: "फोटो 15 MB पेक्षा लहान असावा." }, { status: 413 });
    }
    if (photo && typeof photo !== "string" && photo.size > 0 && !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(photo.type)) {
      return NextResponse.json({ message: "कृपया JPEG, PNG, WebP किंवा AVIF image निवडा." }, { status: 400 });
    }

    if (photo && photo.name && photo.size > 0) {
      const [premiumRows] = await db.query(
        "SELECT is_premium, (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active FROM users WHERE id = ? LIMIT 1",
        [user.id]
      );
      if (!hasActivePremium(premiumRows[0])) {
        return NextResponse.json(
          { message: "फोटो अपलोड किंवा बदलण्यासाठी Premium सदस्यत्व आवश्यक आहे." },
          { status: 403 }
        );
      }
    }

    const father_name = formData.get("father_name");
    const kaka_name = formData.get("kaka_name");
    const mothe_baba = formData.get("mothe_baba");
    const mavshi = formData.get("mavshi");
    const aatemama = formData.get("aatemama");

    const father_occupation = formData.get("father_occupation");

    const mother_name = formData.get("mother_name");

    const brothers = formData.get("brothers");

    const sisters = formData.get("sisters");

    const maternal_uncle = formData.get("maternal_uncle");

    const relatives = formData.get("relatives");

    const address = formData.get("address");

    const mobile = formData.get("mobile");

    const email = formData.get("email");
    const customFieldsInput = String(formData.get("custom_fields") || "{}");
    let customFields;
    try {
      customFields = normalizeCustomProfileFields(JSON.parse(customFieldsInput));
    } catch {
      return NextResponse.json({ message: "अतिरिक्त माहिती योग्य स्वरूपात द्या." }, { status: 400 });
    }
    const visibility = String(formData.get("visibility") || "public");
    if (!["public", "private"].includes(visibility)) {
      return NextResponse.json({ message: "Invalid profile visibility." }, { status: 400 });
    }
    const profileFor = String(formData.get("profile_for") || "self");
    if (!PROFILE_FOR_VALUES.has(profileFor)) {
      return NextResponse.json({ message: "कृपया नोंदणी कोणासाठी आहे ते निवडा." }, { status: 400 });
    }

    // Check schema before updating users so a missing migration cannot cause a partial save.
    const [visibilityColumn] = await db.query("SHOW COLUMNS FROM profiles LIKE 'visibility'");
    if (!visibilityColumn.length) {
      return NextResponse.json(
        { message: "Database setup required: run database/privacy-contact.sql, then try again." },
        { status: 503 }
      );
    }
    const [profileForColumn] = await db.query("SHOW COLUMNS FROM profiles LIKE 'profile_for'");
    if (!profileForColumn.length) {
      return NextResponse.json(
        { message: "Database setup required: run database/profile-for.sql, then try again." },
        { status: 503 }
      );
    }
    const [customFieldsColumn] = await db.query("SHOW COLUMNS FROM profiles LIKE 'custom_fields'");
    if (!customFieldsColumn.length) {
      return NextResponse.json(
        { message: "अतिरिक्त fields सुरू करण्यासाठी database/custom-profile-fields.sql database मध्ये run करा." },
        { status: 503 }
      );
    }

    // UPDATE USER

    try {
      if (gender) {
        await db.query(
          `UPDATE users SET full_name = ?, gender = ? WHERE id = ?`,
          [full_name, gender, user.id]
        );
      } else {
        // Keep the existing gender if an older/incomplete profile form sends it blank.
        await db.query(
          `UPDATE users SET full_name = ? WHERE id = ?`,
          [full_name, user.id]
        );
      }
    } catch (error) {
      console.error("User Update Error:", {
        code: error.code,
        sqlState: error.sqlState,
        message: error.message,
      });

      return NextResponse.json(
        {
          message: process.env.NODE_ENV === "development"
            ? `Failed to update user (${error.code || error.message})`
            : "Failed to update user",
        },
        {
          status: 500,
        }
      );
    }

    // PROFILE EXISTS?

    const [existingProfile] = await db.query(
      `
        SELECT id
        FROM profiles
        WHERE user_id = ?
        `,
      [user.id]
    );

    if (existingProfile.length === 0) {
      await db.query(
        `
        INSERT INTO profiles
(
  user_id,
  
  birth_date,
  birth_place,
  district,
  religion,
  education,
  occupation,
  about_me,
  height,
 
  mother_tongue,
 
  annual_income,
  partner_preference,

  father_name,
  father_occupation,
  mother_name,

  brothers,
  sisters,

  maternal_uncle,
  relatives,

  address,
  mobile,
 
  email,

  kaka_name,
  mothe_baba,
  mavshi,
  aatemama,
  custom_fields,
  visibility,
  profile_for
)
VALUES
(
  ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
  ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
)
        `,
        [
          user.id,

          birth_date,
          birth_place,
          district,
          religion,
          education,
          occupation,
          about_me,
          height,

          mother_tongue,

          annual_income,
          partner_preference,

          father_name,
          father_occupation,
          mother_name,

          brothers,
          sisters,

          maternal_uncle,
          relatives,

          address,
          mobile,

          email,

          kaka_name,
          mothe_baba,
          mavshi,
          aatemama,
          JSON.stringify(customFields),
          visibility,
          profileFor,
        ]
      );
    } else {
      await db.query(
        `
       UPDATE profiles
SET
  
  birth_date = ?,
birth_place = ?,
district = ?,
  religion = ?,
  education = ?,
  occupation = ?,
  about_me = ?,
  height = ?,
 
  mother_tongue = ?,
 
  annual_income = ?,
  partner_preference = ?,

  father_name = ?,
  kaka_name = ?,
mothe_baba = ?,
mavshi = ?,
aatemama = ?,
  father_occupation = ?,
  mother_name = ?,

  brothers = ?,
  sisters = ?,

  maternal_uncle = ?,
  relatives = ?,

  address = ?,
  mobile = ?,
  
  email = ?,
  custom_fields = ?,
  visibility = ?,
  profile_for = ?

WHERE user_id = ?
        `,
        [
          birth_date,
          birth_place,
          district,
          religion,
          education,
          occupation,
          about_me,
          height,

          mother_tongue,

          annual_income,
          partner_preference,

          father_name,
          kaka_name,
          mothe_baba,
          mavshi,
          aatemama,
          father_occupation,
          mother_name,

          brothers,
          sisters,

          maternal_uncle,
          relatives,

          address,
          mobile,

          email,
          JSON.stringify(customFields),
          visibility,
          profileFor,

          user.id,
        ]
      );
    }

    // REMOVE PHOTO

    if (removePhoto) {
      const [oldPhotos] = await db.query("SELECT image_url FROM photos WHERE user_id = ?", [user.id]);

      await db.query(
        `
          DELETE FROM photos
          WHERE user_id = ?
          `,
        [user.id]
      );
      await Promise.allSettled(oldPhotos.map((photoRow) => {
        const publicId = getCloudinaryProfilePublicId(photoRow.image_url);
        return publicId ? cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true }) : Promise.resolve();
      }));
    }

    // PHOTO UPLOAD

    if (photo && photo.name && photo.size > 0) {
      const bytes = await photo.arrayBuffer();

      const buffer = Buffer.from(bytes);

      const base64 = `data:${photo.type};base64,${buffer.toString("base64")}`;

      let result;

      try {
        result = await cloudinary.uploader.upload(base64, getProfileUploadOptions());
      } catch (error) {
        console.error("Cloudinary Error:", error);

        return NextResponse.json(
          {
            message: "Photo upload failed",
          },
          {
            status: 500,
          }
        );
      }

      const [existingPhoto] = await db.query(
        `
          SELECT image_url
          FROM photos
          WHERE user_id = ?
          `,
        [user.id]
      );

      if (existingPhoto.length > 0) {
        await db.query(
          `
          UPDATE photos
          SET image_url = ?
          WHERE user_id = ?
          `,
          [result.secure_url, user.id]
        );
      } else {
        await db.query(
          `
          INSERT INTO photos
          (
            user_id,
            image_url,
            is_primary
          )
          VALUES
          (?, ?, 1)
          `,
          [user.id, result.secure_url]
        );
      }
      await Promise.allSettled(existingPhoto.map((photoRow) => {
        const publicId = getCloudinaryProfilePublicId(photoRow.image_url);
        return publicId ? cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true }) : Promise.resolve();
      }));
    }

    await notifyNewProfile(user.id, full_name).catch((error) => {
      console.error("New profile notification failed:", error.code || error.message);
    });
    revalidateTag("public-profiles", { expire: 0 });

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully",
    });
  } catch (error) {
    console.error("Profile update failed:", {
      code: error.code,
      sqlState: error.sqlState,
      message: error.message,
    });

    return NextResponse.json(
      {
        message: process.env.NODE_ENV === "development"
          ? `Server Error (${error.code || error.message})`
          : "Server Error",
      },
      {
        status: 500,
      }
    );
  }
}
