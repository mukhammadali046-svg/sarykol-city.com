import { Router, type IRouter } from "express";
import jwt from "jsonwebtoken";
import { db } from "@workspace/db";
import { ridesTable, profilesTable, driverApplicationsTable } from "@workspace/db/schema";
import { eq, and, desc, gte } from "drizzle-orm";

const router: IRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || "pamir-connect-jwt-secret-2026";

function getAuthUserId(req: any): string | null {
  try {
    const auth = req.headers.authorization || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
    if (!token) return null;
    const payload = jwt.verify(token, JWT_SECRET) as any;
    return payload?.sub || null;
  } catch { return null; }
}

function requireUser(req: any, res: any): string | null {
  const uid = getAuthUserId(req);
  if (!uid) { res.status(401).json({ error: "Не авторизован" }); return null; }
  return uid;
}

function sanitizeProfile(p: any) {
  if (!p) return null;
  const { passwordHash, email, ...rest } = p;
  return rest;
}

async function enrichRide(ride: typeof ridesTable.$inferSelect) {
  const [driver] = await db.select().from(profilesTable).where(eq(profilesTable.id, ride.driverId));
  return {
    ...ride,
    driver: sanitizeProfile(driver),
  };
}

router.get("/rides", async (req, res) => {
  try {
    const driverId = req.query.driverId as string | undefined;
    const status = (req.query.status as string) || "active";

    let rows;
    if (driverId) {
      rows = await db
        .select()
        .from(ridesTable)
        .where(eq(ridesTable.driverId, driverId))
        .orderBy(desc(ridesTable.createdAt));
    } else {
      rows = await db
        .select()
        .from(ridesTable)
        .where(eq(ridesTable.status, status))
        .orderBy(desc(ridesTable.departureDate));
    }

    const enriched = await Promise.all(rows.map(enrichRide));
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.post("/rides", async (req, res) => {
  try {
    const driverId = requireUser(req, res);
    if (!driverId) return;
    const {
      fromCity, toCity, price, currency, departureDate,
      seatsAvailable, carMake, carModel, carNumber, carPhotoUrl,
      contactPhone, notes,
    } = req.body;

    if (!fromCity || !toCity || !price || !departureDate || !carMake || !carNumber || !contactPhone) {
      return res.status(400).json({ error: "Заполните все обязательные поля" });
    }

    const [app] = await db
      .select()
      .from(driverApplicationsTable)
      .where(eq(driverApplicationsTable.userId, driverId))
      .orderBy(desc(driverApplicationsTable.createdAt))
      .limit(1);
    if (!app || app.status !== "approved") {
      return res.status(403).json({ error: "Только одобренные водители могут добавлять маршруты. Подайте заявку, чтобы стать водителем." });
    }

    const [ride] = await db.insert(ridesTable).values({
      driverId,
      fromCity: fromCity.trim(),
      toCity: toCity.trim(),
      price: Number(price),
      currency: currency || "RUB",
      departureDate: new Date(departureDate),
      seatsAvailable: Number(seatsAvailable) || 3,
      carMake: carMake.trim(),
      carModel: (carModel || "").trim(),
      carNumber: carNumber.trim().toUpperCase(),
      carPhotoUrl: carPhotoUrl || null,
      contactPhone: contactPhone.trim(),
      notes: (notes || "").trim(),
    }).returning();

    const enriched = await enrichRide(ride);

    try {
      const { notifyAll } = await import("../services/notifications");
      const { profilesTable } = await import("@workspace/db/schema");
      const [driver] = await db.select().from(profilesTable).where(eq(profilesTable.id, driverId));
      await notifyAll({
        excludeUserId: driverId,
        type: "route",
        fromUserId: driverId,
        relatedId: ride.id,
        text: `Новый маршрут: ${ride.fromCity} → ${ride.toCity} (${driver?.name || "водитель"})`,
        limit: 200,
      });
    } catch (e) { console.error("[notify ride]", e); }

    res.status(201).json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.get("/rides/:id", async (req, res) => {
  try {
    const [ride] = await db.select().from(ridesTable).where(eq(ridesTable.id, req.params.id));
    if (!ride) return res.status(404).json({ error: "Маршрут не найден" });
    const enriched = await enrichRide(ride);
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.patch("/rides/:id/cancel", async (req, res) => {
  try {
    const driverId = requireUser(req, res);
    if (!driverId) return;
    const [ride] = await db
      .update(ridesTable)
      .set({ status: "cancelled" })
      .where(and(eq(ridesTable.id, req.params.id), eq(ridesTable.driverId, driverId)))
      .returning();
    if (!ride) return res.status(404).json({ error: "Маршрут не найден" });
    const enriched = await enrichRide(ride);
    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

router.delete("/rides/:id", async (req, res) => {
  try {
    const driverId = requireUser(req, res);
    if (!driverId) return;
    await db.delete(ridesTable).where(and(eq(ridesTable.id, req.params.id), eq(ridesTable.driverId, driverId)));
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

export default router;
