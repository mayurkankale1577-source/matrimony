import db from "@/lib/db";
import { decryptStoredMessage, encryptStoredMessage } from "@/lib/message-encryption";

export async function sendMessage(
  senderId,
  receiverId,
  message
) {
  try {
    const [result] = await db.query(
      `
      INSERT INTO messages
      (
        sender_id,
        receiver_id,
        message
      )
      VALUES (?, ?, ?)
      `,
      [senderId, receiverId, encryptStoredMessage(message, senderId, receiverId)]
    );

    return result;
  } catch (error) {
    console.error(
      "sendMessage Error:",
      error.code || error.message
    );

    return null;
  }
}

export async function getMessages(
  userId,
  otherUserId
) {
  try {
    const [rows] = await db.query(
      `
      SELECT *
      FROM messages
      WHERE
        (
          sender_id = ?
          AND receiver_id = ?
        )
        OR
        (
          sender_id = ?
          AND receiver_id = ?
        )
      ORDER BY created_at ASC
      `,
      [
        userId,
        otherUserId,
        otherUserId,
        userId,
      ]
    );

    return rows.map((row) => ({
      ...row,
      message: decryptStoredMessage(row.message, row.sender_id, row.receiver_id),
    }));
  } catch (error) {
    console.error(
      "getMessages Error:",
      error.code || error.message
    );

    return null;
  }
}

export async function getUserById(
  userId
) {
  try {
    const [rows] = await db.query(
      `
      SELECT
        id,
        full_name
      FROM users
      WHERE id = ?
      `,
      [userId]
    );

    return rows[0] || null;
  } catch (error) {
    console.error(
      "getUserById Error:",
      error.code || error.message
    );

    throw error;
  }
}

export async function markMessagesSeen(
  receiverId,
  senderId
) {
  try {
    await db.query(
      `
      UPDATE messages
      SET is_seen = 1
      WHERE receiver_id = ?
      AND sender_id = ?
      `,
      [
        receiverId,
        senderId,
      ]
    );

    return true;
  } catch (error) {
    console.error(
      "markMessagesSeen Error:",
      error.code || error.message
    );

    return false;
  }
}
