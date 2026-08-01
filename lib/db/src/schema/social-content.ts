import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const socialContentTable = pgTable("social_content", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  twitterThread: text("twitter_thread"),
  instagramCaption: text("instagram_caption"),
  teaserBlurb: text("teaser_blurb"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSocialContentSchema = createInsertSchema(socialContentTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSocialContent = z.infer<typeof insertSocialContentSchema>;
export type SocialContent = typeof socialContentTable.$inferSelect;
