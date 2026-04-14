import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const shopApplicationsTable = pgTable("shop_applications", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  applicantId: text("applicant_id"),
  productName: text("product_name").notNull().default(""),
  category: text("category").notNull().default(""),
  description: text("description").notNull().default(""),
  price: text("price").default(""),
  contactPhone: text("contact_phone").default(""),
  contactName: text("contact_name").default(""),
  city: text("city").default(""),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ShopApplication = typeof shopApplicationsTable.$inferSelect;
