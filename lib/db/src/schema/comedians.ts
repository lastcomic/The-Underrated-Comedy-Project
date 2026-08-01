import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const comediansTable = pgTable("comedians", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  bio: text("bio"),
  knownFor: text("known_for"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Comedian = typeof comediansTable.$inferSelect;
export type NewComedian = typeof comediansTable.$inferInsert;
