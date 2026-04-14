import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { shopApplicationsTable, profilesTable, notificationsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";

const router: IRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || "pamir-connect-jwt-secret-2026";

const ADMIN_PHONE = "+992007669480";

function getOptionalUser(req: any): string | null {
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

router.post("/shop/apply", async (req, res) => {
  try {
    const applicantId = getOptionalUser(req);
    const { productName, category, description, price, contactPhone, contactName, city } = req.body;

    if (!productName || !category || !description) {
      return res.status(400).json({ error: "Заполните обязательные поля" });
    }

    const [app] = await db
      .insert(shopApplicationsTable)
      .values({
        applicantId: applicantId || null,
        productName,
        category,
        description,
        price: price || "",
        contactPhone: contactPhone || "",
        contactName: contactName || "",
        city: city || "",
        status: "pending",
      })
      .returning();

    const admins = await db
      .select()
      .from(profilesTable)
      .where(eq(profilesTable.phone, ADMIN_PHONE));

    if (admins.length > 0) {
      const admin = admins[0];
      try {
        await db.insert(notificationsTable).values({
          userId: admin.id,
          type: "shop_application",
          fromUserId: applicantId || null,
          relatedId: app.id,
          text: `Новая заявка: «${productName}» (${category}). Контакт: ${contactName || "—"}, ${contactPhone || "—"}`,
          read: false,
        });
      } catch {}
    }

    return res.json({ success: true, applicationId: app.id });
  } catch (err: any) {
    console.error("shop apply error", err);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

router.get("/shop/applications", async (req, res) => {
  try {
    const userId = getOptionalUser(req);
    if (!userId) return res.status(401).json({ error: "Не авторизован" });

    const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.id, userId));
    if (!profile || profile.phone !== ADMIN_PHONE) {
      return res.status(403).json({ error: "Нет доступа" });
    }

    const apps = await db
      .select()
      .from(shopApplicationsTable)
      .orderBy(shopApplicationsTable.createdAt);

    return res.json(apps.reverse());
  } catch (err: any) {
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

export default router;
