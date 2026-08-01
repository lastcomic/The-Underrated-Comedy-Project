import { pgTable, serial, text, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export type CommentData = {
  author: string;
  text: string;
  likeCount: number;
};

export type ArticleAngle = {
  title: string;
  description: string;
};

export const projectsTable = pgTable("projects", {
  id: serial("id").primaryKey(),
  youtubeUrl: text("youtube_url").notNull(),
  youtubeId: text("youtube_id").notNull(),
  title: text("title"),
  channelName: text("channel_name"),
  channelId: text("channel_id"),
  viewCount: integer("view_count"),
  likeCount: integer("like_count"),
  subscriberCount: integer("subscriber_count"),
  description: text("description"),
  youtubePublishedAt: text("youtube_published_at"),
  thumbnailUrl: text("thumbnail_url"),
  durationSeconds: integer("duration_seconds"),
  pipelineStatus: text("pipeline_status").notNull().default("pending"),
  currentStage: text("current_stage"),
  transcript: text("transcript"),
  comments: json("comments").$type<CommentData[]>(),
  researchSummary: text("research_summary"),
  underratedScore: integer("underrated_score"),
  underratedExplanation: text("underrated_explanation"),
  articleAngles: json("article_angles").$type<ArticleAngle[]>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertProjectSchema = createInsertSchema(projectsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projectsTable.$inferSelect;
