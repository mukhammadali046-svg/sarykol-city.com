import { db } from "@workspace/db";
import { notificationsTable, profilesTable, friendshipsTable } from "@workspace/db/schema";
import { and, eq, or, ne } from "drizzle-orm";

type NotifType = "message" | "post" | "friend" | "friend_accept" | "product" | "route" | "ride" | "like" | "comment" | "invite" | "join_request";

export async function createNotification(opts: {
  userId: string;
  type: NotifType;
  fromUserId?: string | null;
  relatedId?: string | null;
  text: string;
}) {
  if (opts.fromUserId && opts.fromUserId === opts.userId) return null;
  try {
    const [n] = await db.insert(notificationsTable).values({
      userId: opts.userId,
      type: opts.type,
      fromUserId: opts.fromUserId || null,
      relatedId: opts.relatedId || null,
      text: opts.text,
    }).returning();
    return n;
  } catch (err) {
    console.error("[notifications] create failed", err);
    return null;
  }
}

export async function getFriendIds(userId: string): Promise<string[]> {
  const rows = await db
    .select()
    .from(friendshipsTable)
    .where(
      and(
        or(eq(friendshipsTable.requesterId, userId), eq(friendshipsTable.receiverId, userId)),
        eq(friendshipsTable.status, "accepted")
      )
    );
  return rows.map((r) => (r.requesterId === userId ? r.receiverId : r.requesterId));
}

export async function notifyFriends(opts: {
  authorId: string;
  type: NotifType;
  relatedId?: string | null;
  text: string;
}) {
  const friendIds = await getFriendIds(opts.authorId);
  await Promise.all(
    friendIds.map((fid) =>
      createNotification({
        userId: fid,
        type: opts.type,
        fromUserId: opts.authorId,
        relatedId: opts.relatedId,
        text: opts.text,
      })
    )
  );
}

export async function notifyAll(opts: {
  excludeUserId?: string;
  type: NotifType;
  fromUserId?: string | null;
  relatedId?: string | null;
  text: string;
  limit?: number;
}) {
  const condition = opts.excludeUserId ? ne(profilesTable.id, opts.excludeUserId) : undefined;
  const users = await db
    .select({ id: profilesTable.id })
    .from(profilesTable)
    .where(condition as any)
    .limit(opts.limit ?? 500);
  await Promise.all(
    users.map((u) =>
      createNotification({
        userId: u.id,
        type: opts.type,
        fromUserId: opts.fromUserId,
        relatedId: opts.relatedId,
        text: opts.text,
      })
    )
  );
}
