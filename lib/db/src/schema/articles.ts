import { pgTable, serial, integer, text, json, boolean, timestamp } from "drizzle-orm/pg-core";
import { candidatesTable } from "./candidates";

export type ArticleFormat =
  | "full_review"
  | "why_deserves_audience"
  | "comedian_profile"
  | "craft_analysis"
  | "curated_list"
  | "watch_next"
  | "comedy_history";

export type ArticleStatus = "draft" | "approved" | "published" | "rejected";

export const articlesTable = pgTable("articles", {
  id: serial("id").primaryKey(),
  candidateId: integer("candidate_id").notNull().unique().references(() => candidatesTable.id, { onDelete: "cascade" }),
  format: text("format").$type<ArticleFormat>().default("full_review"),
  // AI-generated, editor-editable
  headlineOptions: json("headline_options").$type<string[]>(),
  headline: text("headline"),
  searchTitle: text("search_title"),
  metaDescription: text("meta_description"),
  openingHook: text("opening_hook"),
  content: text("content"),
  keyTakeaway: text("key_takeaway"),
  sourcesSection: text("sources_section"),
  disclosureNote: text("disclosure_note"),
  // Publishing
  status: text("status").notNull().$type<ArticleStatus>().default("draft"),
  slug: text("slug").unique(),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const articleRevisionsTable = pgTable("article_revisions", {
  id: serial("id").primaryKey(),
  articleId: integer("article_id").notNull().references(() => articlesTable.id, { onDelete: "cascade" }),
  headline: text("headline"),
  content: text("content"),
  revisionNote: text("revision_note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Article = typeof articlesTable.$inferSelect;
export type ArticleRevision = typeof articleRevisionsTable.$inferSelect;
