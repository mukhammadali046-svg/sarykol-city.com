import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { shopSellersTable, shopListingsTable, profilesTable, notificationsTable } from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import jwt from "jsonwebtoken";

const router: IRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || "pamir-connect-jwt-secret-2026";
const ADMIN_PHONE = "+992007669480";

function getUser(req: any): string | null {
  try {
    const auth = req.headers.authorization;
    if (!auth) return null;
    const token = auth.split(" ")[1];
    const payload = jwt.verify(token, JWT_SECRET) as any;
    return payload.sub || null;
  } catch {
    return null;
  }
}

function requireUser(req: any, res: any): string | null {
  const uid = getUser(req);
  if (!uid) { res.status(401).json({ error: "Не авторизован" }); return null; }
  return uid;
}

/* ─── Listings (public) ─── */
router.get("/shop/listings", async (req, res) => {
  try {
    const { category, search } = req.query as any;
    const rows = await db
      .select({
        id: shopListingsTable.id,
        title: shopListingsTable.title,
        description: shopListingsTable.description,
        price: shopListingsTable.price,
        category: shopListingsTable.category,
        mediaUrl: shopListingsTable.mediaUrl,
        createdAt: shopListingsTable.createdAt,
        sellerId: shopListingsTable.sellerId,
        businessName: shopSellersTable.businessName,
        sellerCity: shopSellersTable.city,
        sellerPhone: shopSellersTable.phone,
        sellerUserId: shopSellersTable.userId,
        ownerName: profilesTable.name,
        ownerAvatar: profilesTable.avatarUrl,
      })
      .from(shopListingsTable)
      .innerJoin(shopSellersTable, eq(shopListingsTable.sellerId, shopSellersTable.id))
      .innerJoin(profilesTable, eq(shopSellersTable.userId, profilesTable.id))
      .where(and(
        eq(shopListingsTable.isActive, true),
        eq(shopSellersTable.status, "approved"),
      ))
      .orderBy(desc(shopListingsTable.createdAt));

    let filtered = rows;
    if (category) filtered = filtered.filter(r => r.category === category);
    if (search) {
      const s = (search as string).toLowerCase();
      filtered = filtered.filter(r =>
        r.title.toLowerCase().includes(s) ||
        r.description.toLowerCase().includes(s) ||
        r.businessName.toLowerCase().includes(s)
      );
    }
    return res.json(filtered);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

/* ─── Seller status for current user ─── */
router.get("/shop/seller/me", async (req, res) => {
  const uid = requireUser(req, res);
  if (!uid) return;
  try {
    const [seller] = await db
      .select()
      .from(shopSellersTable)
      .where(eq(shopSellersTable.userId, uid));
    return res.json(seller || null);
  } catch {
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

/* ─── Apply to become seller ─── */
router.post("/shop/seller/apply", async (req, res) => {
  const uid = requireUser(req, res);
  if (!uid) return;
  try {
    const existing = await db.select().from(shopSellersTable).where(eq(shopSellersTable.userId, uid));
    if (existing.length > 0) {
      return res.status(400).json({ error: "Вы уже подали заявку", status: existing[0].status });
    }
    const { businessName, category, description, phone, city } = req.body;
    if (!businessName || !category || !description) {
      return res.status(400).json({ error: "Заполните все обязательные поля" });
    }
    const [seller] = await db
      .insert(shopSellersTable)
      .values({ userId: uid, businessName, category, description, phone: phone || "", city: city || "", status: "pending" })
      .returning();

    const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.id, uid));
    const [admins] = await db.select().from(profilesTable).where(eq(profilesTable.phone, ADMIN_PHONE));
    if (admins) {
      try {
        await db.insert(notificationsTable).values({
          userId: admins.id,
          type: "seller_apply",
          fromUserId: uid,
          relatedId: seller.id,
          text: `${profile?.name || "Пользователь"} хочет стать продавцом: «${businessName}» (${category})`,
          read: false,
        });
      } catch {}
    }
    return res.json(seller);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

/* ─── Add listing (approved sellers only) ─── */
router.post("/shop/listings", async (req, res) => {
  const uid = requireUser(req, res);
  if (!uid) return;
  try {
    const [seller] = await db
      .select()
      .from(shopSellersTable)
      .where(and(eq(shopSellersTable.userId, uid), eq(shopSellersTable.status, "approved")));
    if (!seller) return res.status(403).json({ error: "Вы не одобрены как продавец" });

    const { title, description, price, category, mediaUrl } = req.body;
    if (!title || !description || !category) {
      return res.status(400).json({ error: "Заполните обязательные поля" });
    }
    const [listing] = await db
      .insert(shopListingsTable)
      .values({ sellerId: seller.id, userId: uid, title, description, price: price || "", category, mediaUrl: mediaUrl || null })
      .returning();

    try {
      const { notifyAll } = await import("../services/notifications");
      await notifyAll({
        excludeUserId: uid,
        type: "product",
        fromUserId: uid,
        relatedId: listing.id,
        text: `Новый товар в магазине: ${title}${price ? ` — ${price}` : ""}`,
        limit: 200,
      });
    } catch (e) { console.error("[notify product]", e); }

    return res.json(listing);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

/* ─── Delete listing ─── */
router.delete("/shop/listings/:id", async (req, res) => {
  const uid = requireUser(req, res);
  if (!uid) return;
  try {
    await db.delete(shopListingsTable).where(
      and(eq(shopListingsTable.id, req.params.id), eq(shopListingsTable.userId, uid))
    );
    return res.status(204).end();
  } catch {
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

/* ─── Admin: get pending seller applications ─── */
router.get("/shop/admin/sellers", async (req, res) => {
  const uid = requireUser(req, res);
  if (!uid) return;
  try {
    const [me] = await db.select().from(profilesTable).where(eq(profilesTable.id, uid));
    if (!me || me.phone !== ADMIN_PHONE) return res.status(403).json({ error: "Нет доступа" });

    const rows = await db
      .select({
        id: shopSellersTable.id,
        businessName: shopSellersTable.businessName,
        category: shopSellersTable.category,
        description: shopSellersTable.description,
        phone: shopSellersTable.phone,
        city: shopSellersTable.city,
        status: shopSellersTable.status,
        createdAt: shopSellersTable.createdAt,
        userId: shopSellersTable.userId,
        userName: profilesTable.name,
        userAvatar: profilesTable.avatarUrl,
        userCity: profilesTable.city,
      })
      .from(shopSellersTable)
      .innerJoin(profilesTable, eq(shopSellersTable.userId, profilesTable.id))
      .orderBy(desc(shopSellersTable.createdAt));
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

/* ─── Admin: approve or reject seller ─── */
router.patch("/shop/admin/sellers/:id", async (req, res) => {
  const uid = requireUser(req, res);
  if (!uid) return;
  try {
    const [me] = await db.select().from(profilesTable).where(eq(profilesTable.id, uid));
    if (!me || me.phone !== ADMIN_PHONE) return res.status(403).json({ error: "Нет доступа" });

    const { action } = req.body; // "approve" | "reject"
    if (!["approve", "reject"].includes(action)) return res.status(400).json({ error: "Неверное действие" });

    const newStatus = action === "approve" ? "approved" : "rejected";
    const [seller] = await db
      .update(shopSellersTable)
      .set({ status: newStatus, updatedAt: new Date() })
      .where(eq(shopSellersTable.id, req.params.id))
      .returning();

    if (seller) {
      try {
        await db.insert(notificationsTable).values({
          userId: seller.userId,
          type: "seller_status",
          fromUserId: uid,
          relatedId: seller.id,
          text: action === "approve"
            ? `Поздравляем! Ваша заявка продавца «${seller.businessName}» одобрена. Теперь вы можете добавлять товары.`
            : `Ваша заявка продавца «${seller.businessName}» отклонена. Свяжитесь с администратором.`,
          read: false,
        });
      } catch {}
    }
    return res.json(seller);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

/* ─── My listings ─── */
router.get("/shop/listings/mine", async (req, res) => {
  const uid = requireUser(req, res);
  if (!uid) return;
  try {
    const [seller] = await db.select().from(shopSellersTable).where(eq(shopSellersTable.userId, uid));
    if (!seller) return res.json([]);
    const listings = await db
      .select()
      .from(shopListingsTable)
      .where(and(eq(shopListingsTable.sellerId, seller.id), eq(shopListingsTable.isActive, true)))
      .orderBy(desc(shopListingsTable.createdAt));
    return res.json(listings);
  } catch {
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

export default router;
