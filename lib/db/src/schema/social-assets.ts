import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { articlesTable } from "./articles";

export type SocialAssetType =
  | "facebook"
  | "linkedin"
  | "newsletter"
  | "youtube_community"
  | "instagram_carousel"
  | "video_script"
  | "quote_graphic"
  | "discussion_question";

export type SocialAssetStatus = "draft" | "approved" | "rejected";

export const socialAssetsTable = pgTable("social_assets", {
  id: serial("id").primaryKey(),
  articleId: integer("article_id").notNull().references(() => articlesTable.id, { onDelete: "cascade" }),
  type: text("type").notNull().$type<SocialAssetType>(),
  content: text("content").notNull(),
  status: text("status").notNull().$type<SocialAssetStatus>().default("draft"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type SocialAsset = typeof socialAssetsTable.$inferSelect;
