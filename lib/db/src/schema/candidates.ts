import { pgTable, serial, text, integer, timestamp, json } from "drizzle-orm/pg-core";

export type CandidateStatus =
  | "inbox"
  | "researching"
  | "scoring"
  | "drafting"
  | "awaiting_approval"
  | "approved"
  | "published"
  | "rejected";

export type PipelineStatus = "pending" | "running" | "completed" | "failed";

export const candidatesTable = pgTable("candidates", {
  id: serial("id").primaryKey(),
  // Editor-supplied
  youtubeUrl: text("youtube_url").notNull(),
  youtubeId: text("youtube_id").notNull(),
  comedianName: text("comedian_name"),
  specialTitle: text("special_title"),
  releaseYear: integer("release_year"),
  editorNotes: text("editor_notes"),
  suggestedAngle: text("suggested_angle"),
  // Workflow state
  status: text("status").notNull().default("inbox").$type<CandidateStatus>(),
  pipelineStatus: text("pipeline_status").notNull().default("pending").$type<PipelineStatus>(),
  currentStage: text("current_stage"),
  // YouTube metadata (fetched)
  title: text("title"),
  channelName: text("channel_name"),
  channelId: text("channel_id"),
  viewCount: integer("view_count"),
  likeCount: integer("like_count"),
  subscriberCount: integer("subscriber_count"),
  thumbnailUrl: text("thumbnail_url"),
  durationSeconds: integer("duration_seconds"),
  description: text("description"),
  youtubePublishedAt: text("youtube_published_at"),
  transcript: text("transcript"),
  comments: json("comments").$type<Array<{ author: string; text: string; likeCount: number }>>(),
  sourceMaterial: text("source_material"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Candidate = typeof candidatesTable.$inferSelect;
export type NewCandidate = typeof candidatesTable.$inferInsert;
