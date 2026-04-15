import { pgTable, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { profilesTable } from "./profiles";

export const shopSellersTable = pgTable("shop_sellers", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => profilesTable.id, { onDelete: "cascade" }),
  businessName: text("business_name").notNull().default(""),
  category: text("category").notNull().default(""),
  description: text("description").notNull().default(""),
  phone: text("phone").default(""),
  city: text("city").default(""),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shopListingsTable = pgTable("shop_listings", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  sellerId: text("seller_id").notNull().references(() => shopSellersTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => profilesTable.id, { onDelete: "cascade" }),
  title: text("title").notNull().default(""),
  description: text("description").notNull().default(""),
  price: text("price").default(""),
  category: text("category").notNull().default(""),
  mediaUrl: text("media_url"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ShopSeller = typeof shopSellersTable.$inferSelect;
export type ShopListing = typeof shopListingsTable.$inferSelect;
