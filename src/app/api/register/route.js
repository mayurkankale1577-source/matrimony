import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { notifyNewProfile } from "@/lib/notifications";

export async function POST(request) {
  try {
    const { full_name, gender, caste, email, password } = await request.json();
    const allowedCastes = new Set(["Maratha Patil", "Deshmukh"]);

    const normalizedEmail = email?.trim().toLowerCase();

    if (!full_name || !gender || !email || !password || !allowedCastes.has(caste)) {
      return NextResponse.json(
        {
          message: "कृपया सर्व माहिती भरा आणि जात निवडा.",
        },
        { status: 400 }
      );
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
      INSERT INTO profiles (user_id, religion)
      VALUES (?, ?)
      `,
      [result.insertId, caste]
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
