import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { driverApplicationsTable, profilesTable, notificationsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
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

async function requireAdmin(req: any, res: any): Promise<string | null> {
  const uid = requireUser(req, res);
  if (!uid) return null;
  const [me] = await db.select().from(profilesTable).where(eq(profilesTable.id, uid));
  if (!me || me.phone !== ADMIN_PHONE) { res.status(403).json({ error: "Нет доступа" }); return null; }
  return uid;
}

/* My driver application status */
router.get("/drivers/me", async (req, res) => {
  const uid = requireUser(req, res);
  if (!uid) return;
  try {
    const [app] = await db.select().from(driverApplicationsTable).where(eq(driverApplicationsTable.userId, uid)).orderBy(desc(driverApplicationsTable.createdAt));
    return res.json(app || null);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

/* Submit driver application */
router.post("/drivers/apply", async (req, res) => {
  const uid = requireUser(req, res);
  if (!uid) return;
  try {
    const existing = await db.select().from(driverApplicationsTable).where(eq(driverApplicationsTable.userId, uid));
    const current = existing[0];
    if (current && current.status === "pending") {
      return res.status(400).json({ error: "Ваша заявка уже на рассмотрении", status: "pending" });
    }
    if (current && current.status === "approved") {
      return res.status(400).json({ error: "Вы уже одобрены как водитель", status: "approved" });
    }

    const { fullName, phone, city, carMake, carModel, carNumber, carYear, carColor, carPhotoUrl, licensePhotoUrl, experience, routes } = req.body;
    if (!fullName || !phone || !carMake || !carNumber) {
      return res.status(400).json({ error: "Заполните обязательные поля: имя, телефон, марка авто, гос. номер" });
    }

    let saved;
    if (current && current.status === "rejected") {
      [saved] = await db
        .update(driverApplicationsTable)
        .set({
          fullName, phone, city: city || "", carMake, carModel: carModel || "",
          carNumber: carNumber.toUpperCase(), carYear: carYear || "", carColor: carColor || "",
          carPhotoUrl: carPhotoUrl || null, licensePhotoUrl: licensePhotoUrl || null,
          experience: experience || "", routes: routes || "",
          status: "pending", rejectionReason: "", updatedAt: new Date(),
        })
        .where(eq(driverApplicationsTable.id, current.id))
        .returning();
    } else {
      [saved] = await db
        .insert(driverApplicationsTable)
        .values({
          userId: uid, fullName, phone, city: city || "", carMake, carModel: carModel || "",
          carNumber: carNumber.toUpperCase(), carYear: carYear || "", carColor: carColor || "",
          carPhotoUrl: carPhotoUrl || null, licensePhotoUrl: licensePhotoUrl || null,
          experience: experience || "", routes: routes || "",
          status: "pending",
        })
        .returning();
    }

    const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.id, uid));
    const [admin] = await db.select().from(profilesTable).where(eq(profilesTable.phone, ADMIN_PHONE));
    if (admin) {
      try {
        await db.insert(notificationsTable).values({
          userId: admin.id,
          type: "driver_apply",
          fromUserId: uid,
          relatedId: saved.id,
          text: `${profile?.name || "Пользователь"} подал заявку водителя: ${carMake} ${carNumber}`,
          read: false,
        });
      } catch {}
    }

    return res.json(saved);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

/* Admin: list all applications */
router.get("/drivers/admin/applications", async (req, res) => {
  const uid = await requireAdmin(req, res);
  if (!uid) return;
  try {
    const status = (req.query.status as string) || undefined;
    let rows = await db
      .select({
        id: driverApplicationsTable.id,
        userId: driverApplicationsTable.userId,
        fullName: driverApplicationsTable.fullName,
        phone: driverApplicationsTable.phone,
        city: driverApplicationsTable.city,
        carMake: driverApplicationsTable.carMake,
        carModel: driverApplicationsTable.carModel,
        carNumber: driverApplicationsTable.carNumber,
        carYear: driverApplicationsTable.carYear,
        carColor: driverApplicationsTable.carColor,
        carPhotoUrl: driverApplicationsTable.carPhotoUrl,
        licensePhotoUrl: driverApplicationsTable.licensePhotoUrl,
        experience: driverApplicationsTable.experience,
        routes: driverApplicationsTable.routes,
        status: driverApplicationsTable.status,
        rejectionReason: driverApplicationsTable.rejectionReason,
        createdAt: driverApplicationsTable.createdAt,
        userName: profilesTable.name,
        userAvatar: profilesTable.avatarUrl,
      })
      .from(driverApplicationsTable)
      .innerJoin(profilesTable, eq(driverApplicationsTable.userId, profilesTable.id))
      .orderBy(desc(driverApplicationsTable.createdAt));

    if (status) rows = rows.filter((r) => r.status === status);
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

/* Admin: approve / reject */
router.patch("/drivers/admin/applications/:id", async (req, res) => {
  const uid = await requireAdmin(req, res);
  if (!uid) return;
  try {
    const { action, reason } = req.body;
    if (!["approve", "reject"].includes(action)) return res.status(400).json({ error: "Неверное действие" });
    const newStatus = action === "approve" ? "approved" : "rejected";

    const [app] = await db
      .update(driverApplicationsTable)
      .set({ status: newStatus, rejectionReason: action === "reject" ? (reason || "") : "", updatedAt: new Date() })
      .where(eq(driverApplicationsTable.id, req.params.id))
      .returning();
    if (!app) return res.status(404).json({ error: "Заявка не найдена" });

    try {
      await db.insert(notificationsTable).values({
        userId: app.userId,
        type: "driver_status",
        fromUserId: uid,
        relatedId: app.id,
        text: action === "approve"
          ? `🎉 Ваша заявка водителя одобрена! Теперь вы можете добавлять маршруты в разделе «Такси».`
          : `Ваша заявка водителя отклонена.${reason ? ` Причина: ${reason}` : " Свяжитесь с администратором."}`,
        read: false,
      });
    } catch {}

    return res.json(app);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Ошибка сервера" });
  }
});

export default router;
