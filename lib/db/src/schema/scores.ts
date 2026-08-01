import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { candidatesTable } from "./candidates";

export const scoresTable = pgTable("scores", {
  id: serial("id").primaryKey(),
  candidateId: integer("candidate_id").notNull().unique().references(() => candidatesTable.id, { onDelete: "cascade" }),
  // Score dimensions (editor-editable, AI-suggested)
  comedyDistinction: integer("comedy_distinction").notNull().default(0),      // 0-25
  audienceEnthusiasm: integer("audience_enthusiasm").notNull().default(0),    // 0-20
  lackOfCoverage: integer("lack_of_coverage").notNull().default(0),           // 0-15
  shelfLife: integer("shelf_life").notNull().default(0),                       // 0-15
  careerContext: integer("career_context").notNull().default(0),               // 0-10
  discoverability: integer("discoverability").notNull().default(0),            // 0-10
  editorialConfidence: integer("editorial_confidence").notNull().default(0),  // 0-5
  // Totals
  total: integer("total").notNull().default(0),                                // 0-100
  aiRecommended: integer("ai_recommended"),                                    // AI's suggestion
  editorNotes: text("editor_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Score = typeof scoresTable.$inferSelect;
export type NewScore = typeof scoresTable.$inferInsert;
