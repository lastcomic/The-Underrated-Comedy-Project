import { pgTable, serial, integer, text, json, timestamp } from "drizzle-orm/pg-core";
import { candidatesTable } from "./candidates";

export const researchPacketsTable = pgTable("research_packets", {
  id: serial("id").primaryKey(),
  candidateId: integer("candidate_id").notNull().references(() => candidatesTable.id, { onDelete: "cascade" }),
  factualSummary: text("factual_summary"),
  careerContext: text("career_context"),
  releaseContext: text("release_context"),
  existingCoverage: text("existing_coverage"),
  viewerReactionThemes: text("viewer_reaction_themes"),
  distinctiveQualities: text("distinctive_qualities"),
  whyOverlooked: text("why_overlooked"),
  idealAudience: text("ideal_audience"),
  comparablePerformers: text("comparable_performers"),
  potentialAngles: json("potential_angles").$type<Array<{ title: string; description: string }>>(),
  claimsRequiringVerification: text("claims_requiring_verification"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const sourcesTable = pgTable("sources", {
  id: serial("id").primaryKey(),
  researchPacketId: integer("research_packet_id").notNull().references(() => researchPacketsTable.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  title: text("title"),
  retrievedAt: timestamp("retrieved_at").notNull().defaultNow(),
});

export type ResearchPacket = typeof researchPacketsTable.$inferSelect;
export type Source = typeof sourcesTable.$inferSelect;
