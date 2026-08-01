import { Router, type IRouter } from "express";
import { db, candidatesTable, type CandidateStatus } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { extractYouTubeId, fetchVideoData, fetchComments } from "../lib/youtube";
import { fetchTranscript } from "../lib/transcript";

const router: IRouter = Router();

function parseId(param: string | string[]): number {
  return parseInt(Array.isArray(param) ? param[0] : param, 10);
}

function serializeCandidate(c: typeof candidatesTable.$inferSelect) {
  return {
    ...c,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

router.get("/candidates", requireAuth, async (req, res): Promise<void> => {
  const { status } = req.query as { status?: string };
  let rows = await db.select().from(candidatesTable).orderBy(desc(candidatesTable.createdAt));
  if (status) rows = rows.filter((c) => c.status === status);
  res.json(rows.map(serializeCandidate));
});

router.post("/candidates", requireAuth, async (req, res): Promise<void> => {
  const body = req.body as {
    youtubeUrl?: string;
    comedianName?: string;
    specialTitle?: string;
    releaseYear?: number;
    editorNotes?: string;
    suggestedAngle?: string;
  };

  if (!body.youtubeUrl) {
    res.status(400).json({ error: "youtubeUrl is required" });
    return;
  }

  const youtubeId = extractYouTubeId(body.youtubeUrl);
  if (!youtubeId) {
    res.status(400).json({ error: "Invalid YouTube URL" });
    return;
  }

  const [candidate] = await db
    .insert(candidatesTable)
    .values({
      youtubeUrl: body.youtubeUrl,
      youtubeId,
      comedianName: body.comedianName || null,
      specialTitle: body.specialTitle || null,
      releaseYear: body.releaseYear || null,
      editorNotes: body.editorNotes || null,
      suggestedAngle: body.suggestedAngle || null,
      status: "inbox",
      pipelineStatus: "pending",
    })
    .returning();

  res.status(201).json(serializeCandidate(candidate));
});

router.get("/candidates/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, id));
  if (!candidate) { res.status(404).json({ error: "Candidate not found" }); return; }
  res.json(serializeCandidate(candidate));
});

router.patch("/candidates/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const { status, ...rest } = req.body as {
    comedianName?: string;
    specialTitle?: string;
    releaseYear?: number;
    editorNotes?: string;
    suggestedAngle?: string;
    status?: CandidateStatus;
  };

  const [updated] = await db
    .update(candidatesTable)
    .set({ ...rest, ...(status ? { status } : {}), updatedAt: new Date() })
    .where(eq(candidatesTable.id, id))
    .returning();

  if (!updated) { res.status(404).json({ error: "Candidate not found" }); return; }
  res.json(serializeCandidate(updated));
});

router.delete("/candidates/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [deleted] = await db.delete(candidatesTable).where(eq(candidatesTable.id, id)).returning();
  if (!deleted) { res.status(404).json({ error: "Candidate not found" }); return; }
  res.sendStatus(204);
});

router.post("/candidates/:id/fetch", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, id));
  if (!candidate) { res.status(404).json({ error: "Candidate not found" }); return; }

  // Update status to show work is happening
  await db.update(candidatesTable)
    .set({ pipelineStatus: "running", currentStage: "fetch_video_data", updatedAt: new Date() })
    .where(eq(candidatesTable.id, id));

  try {
    const [videoData, transcript, comments] = await Promise.all([
      fetchVideoData(candidate.youtubeId),
      fetchTranscript(candidate.youtubeId),
      fetchComments(candidate.youtubeId),
    ]);

    const [updated] = await db
      .update(candidatesTable)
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
        transcript,
        comments,
        pipelineStatus: "completed",
        currentStage: null,
        status: "inbox",
        updatedAt: new Date(),
      })
      .where(eq(candidatesTable.id, id))
      .returning();

    res.json(serializeCandidate(updated));
  } catch (err) {
    req.log.error({ err, id }, "Failed to fetch candidate metadata");
    await db.update(candidatesTable)
      .set({ pipelineStatus: "failed", currentStage: null, updatedAt: new Date() })
      .where(eq(candidatesTable.id, id));
    res.status(502).json({ error: "Failed to fetch YouTube data. Check that your YouTube API key is configured." });
  }
});

export default router;
