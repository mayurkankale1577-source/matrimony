import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { getDemoAccountProfile } from "@/lib/demo-profiles";
import { hasActivePremium } from "@/services/user.service";

export async function GET() {
  try {
    const cookieStore = await cookies();

    const token =
      cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const user = verifyToken(token);

    if (user?.isDemo) {
      const demoProfile = getDemoAccountProfile();
      return NextResponse.json({
        isDemo: true,
        isPremium: true,
        profile: {
          ...demoProfile,
          full_name: demoProfile.user_full_name,
        },
      });
    }

    const [customFieldColumns] = await db.query("SHOW COLUMNS FROM profiles LIKE 'custom_fields'");
    const customFieldsSelect = customFieldColumns.length
      ? "profiles.custom_fields"
      : "NULL AS custom_fields";

    const [rows] = await db.query(
      `
      SELECT
  users.full_name,
  users.email,
  users.gender,
  users.is_premium,
  users.premium_expiry,
  (users.premium_expiry IS NULL OR users.premium_expiry >= NOW()) AS premium_active,

   
  profiles.birth_date,
  profiles.birth_place,
  profiles.district,
  profiles.religion,
  profiles.profile_for,
  profiles.visibility,
  profiles.education,
  profiles.occupation,
  profiles.about_me,
  profiles.height,
 
  profiles.mother_tongue,
   
  profiles.annual_income,
  profiles.partner_preference,

  profiles.father_name,
  profiles.kaka_name,
profiles.mothe_baba,
profiles.mavshi,
profiles.aatemama,
  profiles.father_occupation,
  profiles.mother_name,

  profiles.brothers,
  profiles.sisters,

  profiles.maternal_uncle,
  profiles.relatives,

  profiles.address,
  profiles.mobile,
  profiles.email,
  ${customFieldsSelect},

  photos.image_url

      FROM users

      LEFT JOIN profiles
        ON users.id = profiles.user_id

      LEFT JOIN photos
        ON users.id = photos.user_id
        AND photos.is_primary = 1

      WHERE users.id = ?
      `,
      [user.id]
    );

    let customFields = rows[0]?.custom_fields || { personal: [], family: [] };
    if (typeof customFields === "string") {
      try { customFields = JSON.parse(customFields); } catch { customFields = { personal: [], family: [] }; }
    }

    return NextResponse.json({
      isPremium: hasActivePremium(rows[0]),
      premiumExpiry: rows[0]?.premium_expiry || null,
      profile: rows[0] ? { ...rows[0], custom_fields: customFields } : null,
    });
  } catch (error) {
    console.log(error);

    return NextResponse.json(
      { message: "Server Error" },
      { status: 500 }
    );
  }
}
