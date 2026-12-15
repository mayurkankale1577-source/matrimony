import db from "@/lib/db";

export async function getContactState(viewerId, targetId) {
  const [blocks] = await db.query(
    `SELECT blocker_id, blocked_id FROM user_blocks
     WHERE (blocker_id = ? AND blocked_id = ?)
        OR (blocker_id = ? AND blocked_id = ?)
     LIMIT 2`,
    [viewerId, targetId, targetId, viewerId]
  );
  const blockedByYou = blocks.some((row) => Number(row.blocker_id) === Number(viewerId));
  const blockedYou = blocks.some((row) => Number(row.blocker_id) === Number(targetId));
  if (blocks.length) return { blocked: true, blockedByYou, blockedYou, requestStatus: null };

  const [requests] = await db.query(
    `SELECT sender_id, status FROM contact_requests
     WHERE (sender_id = ? AND receiver_id = ?)
        OR (sender_id = ? AND receiver_id = ?)
     ORDER BY (status = 'accepted') DESC, created_at DESC LIMIT 1`,
    [viewerId, targetId, targetId, viewerId]
  );
  const requestStatus = requests[0]?.status === "accepted"
    ? "accepted"
    : Number(requests[0]?.sender_id) === Number(viewerId)
      ? requests[0]?.status || null
      : null;
  const incomingRequest = requests[0]?.status === "pending"
    && Number(requests[0]?.sender_id) === Number(targetId);
  return {
    blocked: false,
    blockedByYou: false,
    blockedYou: false,
    requestStatus,
    incomingRequest,
  };
}
