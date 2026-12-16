import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";

export const runtime = "nodejs";

const AMOUNT = 200;
const API_VERSION = "2025-01-01";

function cashfreeConfig() {
  const appId = process.env.CASHFREE_CLIENT_ID?.trim();
  const secret = process.env.CASHFREE_CLIENT_SECRET?.trim();
  const environment = process.env.CASHFREE_ENVIRONMENT?.trim().toLowerCase()
    || (process.env.NODE_ENV === "production" ? "production" : "sandbox");

  if (!appId || !secret || !["production", "sandbox"].includes(environment)) return null;

  return {
    appId,
    secret,
    environment,
    apiBase: environment === "sandbox" ? "https://sandbox.cashfree.com/pg" : "https://api.cashfree.com/pg",
  };
}

export async function POST(request) {
  try {
    const token = (await cookies()).get("token")?.value;
    const user = verifyToken(token);
    if (!user?.id || user.isDemo) {
      return NextResponse.json({ message: "Please sign in with a member account to continue." }, { status: 401 });
    }

    const config = cashfreeConfig();
    if (!config) {
      return NextResponse.json({ message: "Cashfree is not configured yet. Please contact support." }, { status: 503 });
    }

    const body = await request.json().catch(() => ({}));
    const [userRows] = await db.query(
      `SELECT users.id, users.full_name, users.email, profiles.mobile
       FROM users LEFT JOIN profiles ON profiles.user_id = users.id
       WHERE users.id = ? LIMIT 1`,
      [user.id]
    );
    const member = userRows[0];
    if (!member) return NextResponse.json({ message: "Member account was not found." }, { status: 404 });

    const suppliedPhone = typeof body.customerPhone === "string" ? body.customerPhone : "";
    const profilePhone = typeof member.mobile === "string" ? member.mobile : "";
    const phone = (suppliedPhone || profilePhone).replace(/\D/g, "").slice(-10);
    if (!/^\d{10}$/.test(phone)) {
      return NextResponse.json({ message: "Enter a valid 10-digit mobile number to continue with Cashfree." }, { status: 400 });
    }

    const orderId = `matrimony_${user.id}_${Date.now()}_${randomUUID().slice(0, 8)}`;
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") || new URL(request.url).origin;
    if (config.environment === "production") {
      let returnUrl;
      try {
        returnUrl = new URL(baseUrl);
      } catch {
        return NextResponse.json({ message: "Production checkout requires the approved public HTTPS website URL." }, { status: 400 });
      }
      if (returnUrl.protocol !== "https:" || ["localhost", "127.0.0.1", "::1"].includes(returnUrl.hostname)) {
        return NextResponse.json({
          message: "Production Cashfree payments must start from your public HTTPS website, not localhost. Open the deployed site to take a live payment.",
        }, { status: 400 });
      }
    }
    const cashfreeResponse = await fetch(`${config.apiBase}/orders`, {
      method: "POST",
      headers: {
        "x-client-id": config.appId,
        "x-client-secret": config.secret,
        "x-api-version": API_VERSION,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: AMOUNT,
        order_currency: "INR",
        customer_details: {
          customer_id: `member_${user.id}`,
          customer_name: member.full_name || `Member ${user.id}`,
          customer_email: member.email,
          customer_phone: phone,
        },
        order_meta: {
          return_url: `${baseUrl}/dashboard/premium?order_id={order_id}`,
        },
        order_note: "12-month Premium membership",
      }),
      cache: "no-store",
    });
    const cashfreeOrder = await cashfreeResponse.json().catch(() => ({}));
    if (!cashfreeResponse.ok || !cashfreeOrder.payment_session_id) {
      const detail = cashfreeOrder.message || cashfreeOrder.code || cashfreeOrder.type || `HTTP ${cashfreeResponse.status}`;
      console.error("Cashfree order creation failed:", detail);
      return NextResponse.json({
        message: "Could not start payment. Please try again or contact support.",
        ...(process.env.NODE_ENV !== "production" ? { debug: String(detail).slice(0, 240) } : {}),
      }, { status: 502 });
    }

    await db.query(
      `INSERT INTO payment_orders (order_id, user_id, amount, currency, status)
       VALUES (?, ?, ?, 'INR', 'PENDING')`,
      [orderId, user.id, AMOUNT]
    );

    return NextResponse.json({
      orderId,
      paymentSessionId: cashfreeOrder.payment_session_id,
      environment: config.environment,
    });
  } catch (error) {
    console.error("Cashfree order setup failed:", error.code || error.message);
    return NextResponse.json({
      message: "Could not start payment. Please try again later.",
      ...(process.env.NODE_ENV !== "production" ? { debug: String(error.code || error.message).slice(0, 240) } : {}),
    }, { status: 500 });
  }
}
