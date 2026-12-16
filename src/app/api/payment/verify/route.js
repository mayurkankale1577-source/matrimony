import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";

export const runtime = "nodejs";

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
    apiBase: environment === "sandbox" ? "https://sandbox.cashfree.com/pg" : "https://api.cashfree.com/pg",
  };
}

export async function POST(request) {
  const token = (await cookies()).get("token")?.value;
  const user = verifyToken(token);
  if (!user?.id || user.isDemo) return NextResponse.json({ message: "Please sign in to verify payment." }, { status: 401 });

  const { orderId } = await request.json().catch(() => ({}));
  if (typeof orderId !== "string" || !/^matrimony_\d+_\d+_[a-f0-9-]+$/i.test(orderId)) {
    return NextResponse.json({ message: "Invalid payment order." }, { status: 400 });
  }

  const config = cashfreeConfig();
  if (!config) return NextResponse.json({ message: "Cashfree is not configured." }, { status: 503 });

  let connection;
  try {
    const [orderRows] = await db.query(
      "SELECT order_id, user_id, amount, currency, status FROM payment_orders WHERE order_id = ? AND user_id = ? LIMIT 1",
      [orderId, user.id]
    );
    const localOrder = orderRows[0];
    if (!localOrder) return NextResponse.json({ message: "Payment order was not found." }, { status: 404 });
    if (localOrder.status === "PAID") return NextResponse.json({ success: true, status: "PAID" });

    const response = await fetch(`${config.apiBase}/orders/${encodeURIComponent(orderId)}`, {
      headers: {
        "x-client-id": config.appId,
        "x-client-secret": config.secret,
        "x-api-version": API_VERSION,
        Accept: "application/json",
      },
      cache: "no-store",
    });
    const cashfreeOrder = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Cashfree order status lookup failed:", cashfreeOrder.code || cashfreeOrder.type || response.status);
      return NextResponse.json({ message: "We could not confirm the payment yet. Please check again shortly." }, { status: 502 });
    }

    const orderIsPaid = cashfreeOrder.order_status === "PAID"
      && Number(cashfreeOrder.order_amount) === Number(localOrder.amount)
      && cashfreeOrder.order_currency === localOrder.currency;

    if (!orderIsPaid) {
      const status = cashfreeOrder.order_status === "ACTIVE" ? "PENDING" : "FAILED";
      if (status === "FAILED") {
        await db.query("UPDATE payment_orders SET status = ? WHERE order_id = ? AND status <> 'PAID'", [status, orderId]);
      }
      return NextResponse.json({ success: false, status });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();
    const [lockedOrders] = await connection.query(
      "SELECT status FROM payment_orders WHERE order_id = ? AND user_id = ? FOR UPDATE",
      [orderId, user.id]
    );
    if (lockedOrders[0]?.status !== "PAID") {
      await connection.query(
        `UPDATE users
         SET is_premium = 1,
             premium_expiry = DATE_ADD(GREATEST(COALESCE(premium_expiry, CURRENT_DATE()), CURRENT_DATE()), INTERVAL 12 MONTH)
         WHERE id = ?`,
        [user.id]
      );
      await connection.query(
        "UPDATE payment_orders SET status = 'PAID', paid_at = CURRENT_TIMESTAMP WHERE order_id = ? AND user_id = ?",
        [orderId, user.id]
      );
    }
    await connection.commit();
    return NextResponse.json({ success: true, status: "PAID" });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    console.error("Cashfree payment verification failed:", error.code || error.message);
    return NextResponse.json({ message: "Payment verification failed. Please contact support if money was deducted." }, { status: 500 });
  } finally {
    connection?.release();
  }
}
