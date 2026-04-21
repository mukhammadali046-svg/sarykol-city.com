import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { friendshipsTable, profilesTable } from "@workspace/db/schema";
import { eq, or, and, ne, ilike, not, inArray, sql } from "drizzle-orm";
import jwt from "jsonwebtoken";
import { createNotification } from "../services/notifications";

const router: IRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || "pamir-connect-jwt-secret-2026";

function getUserFromReq(req: any): string | null {
  try {
    const auth = req.headers.authorization;
    if (!auth?.startsWith("Bearer ")) return null;
    const payload = jwt.verify(auth.slice(7), JWT_SECRET) as { sub: string };
    return payload.sub;
  } catch {
    return null;
  }
}

function sanitizeProfile(p: typeof profilesTable.$inferSelect) {
  const { passwordHash, email, phone, ...rest } = p;
  return rest;
}

async function enrichFriendship(f: typeof friendshipsTable.$inferSelect, viewerId: string) {
  const otherId = f.requesterId === viewerId ? f.receiverId : f.requesterId;
  const [other] = await db.select().from(profilesTable).where(eq(profilesTable.id, otherId));
  return {
    ...f,
    user: other ? sanitizeProfile(other) : null,
    isRequester: f.requesterId === viewerId,
  };
}

router.get("/friends", async (req, res) => {
  try {
    const userId = (req.query.userId as string) || getUserFromReq(req);
    if (!userId) return res.status(400).json({ error: "userId обязателен" });

    const friendships = await db
      .select()
      .from(friendshipsTable)
      .where(
        and(
          or(eq(friendshipsTable.requesterId, userId), eq(friendshipsTable.receiverId, userId)),
          eq(friendshipsTable.status, "accepted")
        )
      );

    const enriched = await Promise.all(friendships.map(f => enrichFriendship(f, userId)));
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/friends/requests", async (req, res) => {
  try {
    const userId = (req.query.userId as string) || getUserFromReq(req);
    if (!userId) return res.status(400).json({ error: "userId обязателен" });

    const incoming = await db
      .select()
      .from(friendshipsTable)
      .where(and(eq(friendshipsTable.receiverId, userId), eq(friendshipsTable.status, "pending")));

    const enriched = await Promise.all(incoming.map(f => enrichFriendship(f, userId)));
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/friends/status", async (req, res) => {
  try {
    const { userId, targetId } = req.query as { userId: string; targetId: string };
    if (!userId || !targetId) return res.status(400).json({ error: "userId и targetId обязательны" });

    const [friendship] = await db
      .select()
      .from(friendshipsTable)
      .where(
        or(
          and(eq(friendshipsTable.requesterId, userId), eq(friendshipsTable.receiverId, targetId)),
          and(eq(friendshipsTable.requesterId, targetId), eq(friendshipsTable.receiverId, userId))
        )
      );

    if (!friendship) return res.json({ status: "none" });
    res.json({ status: friendship.status, id: friendship.id, isRequester: friendship.requesterId === userId });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/friends/suggestions", async (req, res) => {
  try {
    const userId = (req.query.userId as string) || getUserFromReq(req);
    const search = (req.query.search as string) || "";
    if (!userId) return res.status(400).json({ error: "userId обязателен" });

    const myFriendships = await db
      .select()
      .from(friendshipsTable)
      .where(or(eq(friendshipsTable.requesterId, userId), eq(friendshipsTable.receiverId, userId)));

    const excludeIds = new Set<string>([userId]);
    for (const f of myFriendships) {
      excludeIds.add(f.requesterId);
      excludeIds.add(f.receiverId);
    }

    let query = db.select().from(profilesTable).$dynamic();
    if (search) {
      query = query.where(ilike(profilesTable.name, `%${search}%`));
    }
    const allProfiles = await query.limit(50);

    const suggestions = allProfiles
      .filter(p => !excludeIds.has(p.id))
      .slice(0, 20);

    res.json(suggestions.map(sanitizeProfile));
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/friends/request", async (req, res) => {
  try {
    const { requesterId, receiverId } = req.body;
    if (!requesterId || !receiverId) return res.status(400).json({ error: "requesterId и receiverId обязательны" });
    if (requesterId === receiverId) return res.status(400).json({ error: "Нельзя добавить себя в друзья" });

    const existing = await db
      .select()
      .from(friendshipsTable)
      .where(
        or(
          and(eq(friendshipsTable.requesterId, requesterId), eq(friendshipsTable.receiverId, receiverId)),
          and(eq(friendshipsTable.requesterId, receiverId), eq(friendshipsTable.receiverId, requesterId))
        )
      );

    if (existing.length > 0) {
      const f = existing[0];
      if (f.status === "accepted") return res.status(409).json({ error: "Уже в друзьях" });
      if (f.status === "pending") return res.status(409).json({ error: "Запрос уже отправлен" });
    }

    const [friendship] = await db
      .insert(friendshipsTable)
      .values({ requesterId, receiverId, status: "pending" })
      .returning();

    try {
      const [requester] = await db.select().from(profilesTable).where(eq(profilesTable.id, requesterId));
      await createNotification({
        userId: receiverId,
        type: "friend",
        fromUserId: requesterId,
        relatedId: friendship.id,
        text: `${requester?.name || "Пользователь"} хочет добавить вас в друзья`,
      });
    } catch (e) { console.error("[notify friend req]", e); }

    res.status(201).json(friendship);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.patch("/friends/:id", async (req, res) => {
  try {
    const { action } = req.body;
    const userId = getUserFromReq(req) || req.body.userId;
    if (!action || !["accept", "reject"].includes(action)) return res.status(400).json({ error: "action: accept | reject" });

    const [friendship] = await db.select().from(friendshipsTable).where(eq(friendshipsTable.id, req.params.id));
    if (!friendship) return res.status(404).json({ error: "Запрос не найден" });
    if (userId && friendship.receiverId !== userId) return res.status(403).json({ error: "Нет прав" });

    const status = action === "accept" ? "accepted" : "rejected";
    const [updated] = await db
      .update(friendshipsTable)
      .set({ status, updatedAt: new Date() })
      .where(eq(friendshipsTable.id, req.params.id))
      .returning();

    if (action === "accept") {
      try {
        const [receiver] = await db.select().from(profilesTable).where(eq(profilesTable.id, friendship.receiverId));
        await createNotification({
          userId: friendship.requesterId,
          type: "friend_accept",
          fromUserId: friendship.receiverId,
          relatedId: friendship.id,
          text: `${receiver?.name || "Пользователь"} принял ваш запрос в друзья`,
        });
      } catch (e) { console.error("[notify friend accept]", e); }
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/friends/:id", async (req, res) => {
  try {
    const userId = getUserFromReq(req) || req.body.userId;
    const [friendship] = await db.select().from(friendshipsTable).where(eq(friendshipsTable.id, req.params.id));
    if (!friendship) return res.status(404).json({ error: "Не найдено" });

    if (userId && friendship.requesterId !== userId && friendship.receiverId !== userId) {
      return res.status(403).json({ error: "Нет прав" });
    }

    await db.delete(friendshipsTable).where(eq(friendshipsTable.id, req.params.id));
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/invite/:userId", async (req, res) => {
  try {
    const [profile] = await db
      .select({ id: profilesTable.id, name: profilesTable.name, avatarUrl: profilesTable.avatarUrl, city: profilesTable.city })
      .from(profilesTable)
      .where(eq(profilesTable.id, req.params.userId));
    if (!profile) return res.status(404).json({ error: "Пользователь не найден" });
    res.json(profile);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
