import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { sendMessage } from "@/services/message.service";
import { getContactState } from "@/lib/contact-access";
import { isMessageEncryptionConfigured } from "@/lib/message-encryption";
import db from "@/lib/db";
import { hasActivePremium } from "@/services/user.service";

export async function POST(request) {
  try {
    const cookieStore = await cookies();

    const token =
      cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        {
          message: "Unauthorized",
        },
        {
          status: 401,
        }
      );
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

    if (!user) {
      return NextResponse.json({ message: "Please sign in again." }, { status: 401 });
    }
    if (user.isDemo) {
      return NextResponse.json({ message: "Messages are not saved in the review demo." }, { status: 403 });
    }
    if (!isMessageEncryptionConfigured()) {
      return NextResponse.json(
        { message: "Secure message storage is not configured. Set MESSAGE_ENCRYPTION_KEY before sending messages." },
        { status: 503 }
      );
    }

    const {
      receiverId,
      message,
    } = await request.json();

    const targetId = Number(receiverId);
    if (!Number.isSafeInteger(targetId) || targetId < 1 || targetId === Number(user.id)) {
      return NextResponse.json(
        {
          message:
            "Receiver is required",
        },
        {
          status: 400,
        }
      );
    }

    const [senderRows] = await db.query("SELECT is_premium, (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active FROM users WHERE id = ? LIMIT 1", [user.id]);
    if (!hasActivePremium(senderRows[0])) {
      return NextResponse.json({ message: "Premium membership is required to send messages." }, { status: 403 });
    }
    const [targetRows] = await db.query("SELECT visibility FROM profiles WHERE user_id = ? LIMIT 1", [targetId]);
    if (!targetRows.length) return NextResponse.json({ message: "This profile is not available." }, { status: 404 });
    const contactState = await getContactState(user.id, targetId);
    if (contactState.blocked) {
      return NextResponse.json({ message: "Messaging is unavailable for this member." }, { status: 403 });
    }
    if (targetRows[0].visibility === "private" && contactState.requestStatus !== "accepted") {
      return NextResponse.json({ message: "Send a contact request and wait for approval before messaging." }, { status: 403 });
    }

    if (
      !message ||
      !message.trim()
    ) {
      return NextResponse.json(
        {
          message:
            "Message is required",
        },
        {
          status: 400,
        }
      );
    }
    if (message.length > 5000) {
      return NextResponse.json({ message: "Messages can contain up to 5,000 characters." }, { status: 400 });
    }

    const result =
      await sendMessage(
        user.id,
        targetId,
        message.trim()
      );

    if (!result) {
      return NextResponse.json(
        {
          message: "Messaging is temporarily unavailable. Please try again later.",
        },
        {
          status: 503,
        }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Message sent",
    });
  } catch (error) {
    console.error(
      "Send Message API Error:",
      error
    );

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
