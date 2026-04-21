import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { notificationsTable, profilesTable } from "@workspace/db/schema";
import { eq, and, sql, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/notifications", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) return res.status(400).json({ error: "userId is required" });
    const limit = Math.min(Number(req.query.limit) || 30, 100);
    const offset = Number(req.query.offset) || 0;

    const notifications = await db
      .select()
      .from(notificationsTable)
      .where(eq(notificationsTable.userId, userId))
      .orderBy(desc(notificationsTable.createdAt))
      .limit(limit)
      .offset(offset);

    const fromIds = Array.from(new Set(notifications.map((n) => n.fromUserId).filter(Boolean) as string[]));
    const fromUsers = fromIds.length
      ? await db.select().from(profilesTable).where(sql`${profilesTable.id} IN (${sql.join(fromIds.map((i) => sql`${i}`), sql`, `)})`)
      : [];
    const usersMap = new Map(fromUsers.map((u) => {
      const { passwordHash, email, phone, ...safe } = u as any;
      return [u.id, safe];
    }));

    const enriched = notifications.map((n) => ({
      id: n.id,
      type: n.type,
      fromUser: n.fromUserId ? usersMap.get(n.fromUserId) || null : null,
      relatedId: n.relatedId,
      text: n.text,
      read: n.read,
      createdAt: n.createdAt,
    }));
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/notifications/unread-count", async (req, res) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) return res.status(400).json({ error: "userId is required" });
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notificationsTable)
      .where(and(eq(notificationsTable.userId, userId), eq(notificationsTable.read, false)));
    res.json({ count: Number(row?.count ?? 0) });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.patch("/notifications/:id/read", async (req, res) => {
  try {
    const [notification] = await db
      .update(notificationsTable)
      .set({ read: true })
      .where(eq(notificationsTable.id, req.params.id))
      .returning();
    if (!notification) return res.status(404).json({ error: "Notification not found" });
    res.json({ id: notification.id, read: notification.read });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/notifications/read-all", async (req, res) => {
  try {
    const userId = req.body.userId || req.query.userId;
    if (!userId) return res.status(400).json({ error: "userId is required" });
    await db
      .update(notificationsTable)
      .set({ read: true })
      .where(and(eq(notificationsTable.userId, userId), eq(notificationsTable.read, false)));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
