import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";

export type MemoryCategory =
  | "headline_pattern"
  | "article_format"
  | "topic_performance"
  | "comparison_style"
  | "phrases_to_avoid"
  | "editor_correction"
  | "other";

export const editorialMemoryTable = pgTable("editorial_memory", {
  id: serial("id").primaryKey(),
  category: text("category").notNull().$type<MemoryCategory>(),
  lesson: text("lesson").notNull(),
  example: text("example"),
  approved: boolean("approved").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type EditorialMemory = typeof editorialMemoryTable.$inferSelect;
