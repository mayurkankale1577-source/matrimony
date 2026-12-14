import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "@/lib/db";
import { notifyAdmins } from "@/lib/notifications";

export async function POST(req) {
  try {
    const { email, password } = await req.json();
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return NextResponse.json(
        {
          message:
            "Email and Password required",
        },
        {
          status: 400,
        }
      );
    }

    const demoEmail = process.env.CASHFREE_DEMO_EMAIL?.trim().toLowerCase();
    const demoPassword = process.env.CASHFREE_DEMO_PASSWORD;
    const demoLoginEnabled = process.env.CASHFREE_DEMO_LOGIN_ENABLED === "true";

    if (
      demoLoginEnabled &&
      demoEmail &&
      demoPassword &&
      email.trim().toLowerCase() === demoEmail &&
      password === demoPassword
    ) {
      if (!process.env.JWT_SECRET) {
        return NextResponse.json(
          { message: "JWT Secret Missing" },
          { status: 500 }
        );
      }

      const token = jwt.sign(
        {
          id: "cashfree-review-demo",
          email: demoEmail,
          role: "user",
          isDemo: true,
          is_premium: true,
        },
        process.env.JWT_SECRET,
        { expiresIn: "12h" }
      );

      const response = NextResponse.json({
        success: true,
        message: "Login Success",
      });

      response.cookies.set("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 12,
        path: "/",
      });

      return response;
    }

    const [users] = await db.query(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    if (users.length === 0) {
      return NextResponse.json(
        { message: "Invalid Email" },
        { status: 401 }
      );
    }

    const user = users[0];

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );



    if (!isMatch) {
      return NextResponse.json(
        { message: "Invalid Password" },
        { status: 401 }
      );
    }

    if (!process.env.JWT_SECRET) {
      return NextResponse.json(
        {
          message: "JWT Secret Missing",
        },
        {
          status: 500,
        }
      );
    }
    
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    const response = NextResponse.json({
      success: true,
      message: "Login Success",
    });

    await notifyAdmins({
      eventKey: `user-login-${user.id}-${Date.now()}`,
      type: "user_login",
      title: "नवीन लॉगिन",
      body: `${user.email} यांनी Matrimony मध्ये लॉगिन केले.`,
      href: "/dashboard/admin/users",
    }, user.id).catch((error) => {
      console.error("Login notification failed:", error.code || error.message);
    });

    response.cookies.set("token", token, {
      httpOnly: true,
      secure:
        process.env.NODE_ENV ===
        "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error(
      "Login Error:",
      error
    );

    return NextResponse.json(
      { message: "Server Error" },
      { status: 500 }
    );
  }
}
