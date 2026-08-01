import { db, projectsTable, articlesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";
import { fetchVideoData, fetchComments } from "./youtube";
import { fetchTranscript } from "./transcript";
import {
  generateResearchSummary,
  calculateUnderratedScore,
  generateArticleAngles,
  generateArticleDraft,
} from "./ai";

type PipelineStage =
  | "fetch_video_data"
  | "fetch_transcript"
  | "fetch_comments"
  | "research"
  | "underrated_score"
  | "article_angles"
  | "draft_article";

async function setStage(id: number, stage: PipelineStage): Promise<void> {
  await db
    .update(projectsTable)
    .set({ currentStage: stage, updatedAt: new Date() })
    .where(eq(projectsTable.id, id));
}

async function failPipeline(id: number, err: unknown): Promise<void> {
  logger.error({ err, projectId: id }, "Pipeline failed");
  await db
    .update(projectsTable)
    .set({ pipelineStatus: "failed", updatedAt: new Date() })
    .where(eq(projectsTable.id, id));
}

export async function runPipeline(projectId: number): Promise<void> {
  try {
    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, projectId));

    if (!project) {
      logger.error({ projectId }, "Project not found for pipeline");
      return;
    }

    const youtubeId = project.youtubeId;
    logger.info({ projectId, youtubeId }, "Starting pipeline");

    // Stage 1: Fetch video data
    await setStage(projectId, "fetch_video_data");
    const videoData = await fetchVideoData(youtubeId);
    await db
      .update(projectsTable)
      .set({
        title: videoData.title,
        channelName: videoData.channelName,
        channelId: videoData.channelId,
        viewCount: videoData.viewCount,
        likeCount: videoData.likeCount,
        subscriberCount: videoData.subscriberCount,
        description: videoData.description,
        youtubePublishedAt: videoData.youtubePublishedAt,
        thumbnailUrl: videoData.thumbnailUrl,
        durationSeconds: videoData.durationSeconds,
        updatedAt: new Date(),
      })
      .where(eq(projectsTable.id, projectId));

    // Stage 2: Fetch transcript
    await setStage(projectId, "fetch_transcript");
    const transcript = await fetchTranscript(youtubeId);
    await db
      .update(projectsTable)
      .set({ transcript, updatedAt: new Date() })
      .where(eq(projectsTable.id, projectId));

    // Stage 3: Fetch comments
    await setStage(projectId, "fetch_comments");
    const comments = await fetchComments(youtubeId);
    await db
      .update(projectsTable)
      .set({ comments, updatedAt: new Date() })
      .where(eq(projectsTable.id, projectId));

    // Build context for AI stages
    const ctx = {
      title: videoData.title,
      channelName: videoData.channelName,
      viewCount: videoData.viewCount,
      likeCount: videoData.likeCount,
      subscriberCount: videoData.subscriberCount,
      description: videoData.description,
      youtubePublishedAt: videoData.youtubePublishedAt,
      durationSeconds: videoData.durationSeconds,
      transcript,
      comments,
    };

    // Stage 4: Research
    await setStage(projectId, "research");
    const researchSummary = await generateResearchSummary(ctx);
    await db
      .update(projectsTable)
      .set({ researchSummary, updatedAt: new Date() })
      .where(eq(projectsTable.id, projectId));

    // Stage 5: Underrated Score
    await setStage(projectId, "underrated_score");
    const { score, explanation } = await calculateUnderratedScore(ctx);
    await db
      .update(projectsTable)
      .set({ underratedScore: score, underratedExplanation: explanation, updatedAt: new Date() })
      .where(eq(projectsTable.id, projectId));

    // Stage 6: Article angles
    await setStage(projectId, "article_angles");
    const articleAngles = await generateArticleAngles(ctx, researchSummary);
    await db
      .update(projectsTable)
      .set({ articleAngles, updatedAt: new Date() })
      .where(eq(projectsTable.id, projectId));

    // Stage 7: Draft article
    await setStage(projectId, "draft_article");
    const topAngle = articleAngles[0] || { title: "The Case For This Special", description: "Why it deserves attention." };
    const draft = await generateArticleDraft(ctx, researchSummary, topAngle, score);

    // Check if article already exists for this project
    const [existingArticle] = await db
      .select()
      .from(articlesTable)
      .where(eq(articlesTable.projectId, projectId));

    if (existingArticle) {
      await db
        .update(articlesTable)
        .set({ headline: draft.headline, content: draft.content, updatedAt: new Date() })
        .where(eq(articlesTable.id, existingArticle.id));
    } else {
      await db.insert(articlesTable).values({
        projectId,
        headline: draft.headline,
        content: draft.content,
        published: false,
      });
    }

    // Mark pipeline complete
    await db
      .update(projectsTable)
      .set({ pipelineStatus: "completed", currentStage: null, updatedAt: new Date() })
      .where(eq(projectsTable.id, projectId));

    logger.info({ projectId }, "Pipeline completed successfully");
  } catch (err) {
    await failPipeline(projectId, err);
  }
}
