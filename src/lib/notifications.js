import { createHash } from "node:crypto";
import db from "@/lib/db";
import { sendNotification, setVapidDetails } from "web-push";

function pushIsConfigured() {
  return Boolean(
    process.env.VAPID_PUBLIC_KEY &&
      process.env.VAPID_PRIVATE_KEY &&
      process.env.VAPID_SUBJECT
  );
}

async function sendPushToUsers(userIds, notification) {
  if (!pushIsConfigured() || userIds.length === 0) return;

  setVapidDetails(
    process.env.VAPID_SUBJECT,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const [subscriptions] = await db.query(
    `SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id IN (?)`,
    [userIds]
  );

  const payload = JSON.stringify({
    title: notification.title,
    body: notification.body,
    href: notification.href || "/",
  });

  await Promise.allSettled(
    subscriptions.map(async (row) => {
      try {
        await sendNotification(
          {
            endpoint: row.endpoint,
            keys: { p256dh: row.p256dh, auth: row.auth },
          },
          payload
        );
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          await db.query("DELETE FROM push_subscriptions WHERE id = ?", [row.id]);
        } else {
          console.error("Push notification delivery failed:", error.statusCode);
        }
      }
    })
  );
}

export async function notifyUsers(userIds, notification) {
  const recipients = [...new Set(userIds.map(Number).filter(Number.isInteger))];
  if (!recipients.length) return;

  const insertResults = await Promise.all(
    recipients.map((userId) =>
      db.query(
        `INSERT IGNORE INTO notifications (user_id, event_key, type, title, body, href)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          userId,
          notification.eventKey,
          notification.type,
          notification.title,
          notification.body,
          notification.href || "/",
        ]
      )
    )
  );
  const newlyNotifiedUsers = recipients.filter(
    (_, index) => insertResults[index][0].affectedRows > 0
  );

  await sendPushToUsers(newlyNotifiedUsers, notification);
}

export async function notifyAllMembersExcept(userId, notification) {
  const [users] = await db.query("SELECT id FROM users WHERE id <> ?", [userId]);
  await notifyUsers(
    users.map((user) => user.id),
    notification
  );
}

export async function notifyNewProfile(userId, fullName) {
  const numericUserId = Number(userId);
  if (!Number.isSafeInteger(numericUserId) || numericUserId <= 0) return;
  const [profileRows] = await db.query(
    "SELECT visibility FROM profiles WHERE user_id = ? LIMIT 1",
    [numericUserId]
  );
  if (!profileRows.length || profileRows[0].visibility === "private") return;

  await notifyAllMembersExcept(numericUserId, {
    eventKey: `profile-added-${numericUserId}`,
    type: "new_profile",
    title: "नवीन प्रोफाइल जोडले",
    body: `${fullName || "नवीन सदस्य"} यांचे प्रोफाइल पाहण्यासाठी येथे टॅप करा.`,
    href: `/profile/${numericUserId}`,
  });
}

export async function backfillRecentProfilesForUser(recipientId) {
  const numericRecipientId = Number(recipientId);
  if (!Number.isSafeInteger(numericRecipientId) || numericRecipientId <= 0) return;

  const [profiles] = await db.query(
    `SELECT users.id, users.full_name FROM users
     INNER JOIN profiles ON profiles.user_id = users.id
     WHERE users.id <> ? AND profiles.visibility = 'public'
       AND users.created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
     ORDER BY users.created_at DESC LIMIT 50`,
    [numericRecipientId]
  );

  for (const profile of profiles) {
    await notifyUsers([numericRecipientId], {
      eventKey: `profile-added-${profile.id}`,
      type: "new_profile",
      title: "नवीन प्रोफाइल जोडले",
      body: `${profile.full_name || "नवीन सदस्य"} यांचे प्रोफाइल पाहण्यासाठी येथे टॅप करा.`,
      href: `/profile/${profile.id}`,
    });
  }
}

export async function notifyAdmins(notification, exceptUserId = null) {
  const [admins] = exceptUserId
    ? await db.query("SELECT id FROM users WHERE role = 'admin' AND id <> ?", [exceptUserId])
    : await db.query("SELECT id FROM users WHERE role = 'admin'");
  await notifyUsers(
    admins.map((admin) => admin.id),
    notification
  );
}

export function hashPushEndpoint(endpoint) {
  return createHash("sha256").update(endpoint).digest("hex");
}

export function getPublicVapidKey() {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
}
