import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { notifyNewProfile } from "@/lib/notifications";
import { PROFILE_FOR_VALUES } from "@/lib/profile-for";

export async function POST(request) {
  try {
    const { full_name, gender, caste, email, password, profile_for: rawProfileFor } = await request.json();
    const profileFor = String(rawProfileFor || "self");
    const allowedCastes = new Set(["Maratha Patil", "Deshmukh"]);

    const normalizedEmail = email?.trim().toLowerCase();

    if (!full_name || !gender || !email || !password || !allowedCastes.has(caste) || !PROFILE_FOR_VALUES.has(profileFor)) {
      return NextResponse.json(
        {
          message: "कृपया सर्व माहिती भरा आणि जात निवडा.",
        },
        { status: 400 }
      );
    }

    const [profileForColumn] = await db.query("SHOW COLUMNS FROM profiles LIKE 'profile_for'");
    if (!profileForColumn.length) {
      return NextResponse.json({ message: "Database setup required: run database/profile-for.sql, then register again." }, { status: 503 });
    }

    const [existing] = await db.query(
      `
        SELECT id
        FROM users
        WHERE email = ?
        `,
      [normalizedEmail]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        {
          message: "हा ईमेल आधीपासून नोंदणीकृत आहे.",
        },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Create User
    const [result] = await db.query(
      `
        INSERT INTO users
(
  full_name,
  gender,
  email,
  password
)
        VALUES
        (?, ?, ?, ?)
        `,
      [full_name, gender, normalizedEmail, hashedPassword]
    );

    // Create Empty Profile Row
    await db.query(
      `
      INSERT INTO profiles (user_id, religion, profile_for)
      VALUES (?, ?, ?)
      `,
      [result.insertId, caste, profileFor]
    );

    await notifyNewProfile(result.insertId, full_name).catch((error) => {
      console.error("New profile notification failed:", error.code || error.message);
    });

    return NextResponse.json({
      success: true,
      message: "नोंदणी यशस्वी झाली.",
    });
  } catch (error) {
    console.error("Register Error:", error);

    return NextResponse.json(
      {
        message: "नोंदणी पूर्ण होऊ शकली नाही. कृपया पुन्हा प्रयत्न करा.",
      },
      {
        status: 500,
      }
    );
  }
}
