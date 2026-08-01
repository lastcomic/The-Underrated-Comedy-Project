import { Router, type IRouter } from "express";
import { db, scoresTable, candidatesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

function parseId(p: string | string[]) {
  return parseInt(Array.isArray(p) ? p[0] : p, 10);
}

function serializeScore(s: typeof scoresTable.$inferSelect) {
  return { ...s, createdAt: s.createdAt.toISOString(), updatedAt: s.updatedAt.toISOString() };
}

router.get("/candidates/:id/score", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const [score] = await db.select().from(scoresTable).where(eq(scoresTable.candidateId, candidateId));
  if (!score) { res.status(404).json({ error: "Score not found" }); return; }
  res.json(serializeScore(score));
});

router.put("/candidates/:id/score", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const body = req.body as {
    comedyDistinction?: number;
    audienceEnthusiasm?: number;
    lackOfCoverage?: number;
    shelfLife?: number;
    careerContext?: number;
    discoverability?: number;
    editorialConfidence?: number;
    editorNotes?: string;
  };

  // Clamp each dimension to its max
  const comedyDistinction = Math.min(25, Math.max(0, body.comedyDistinction ?? 0));
  const audienceEnthusiasm = Math.min(20, Math.max(0, body.audienceEnthusiasm ?? 0));
  const lackOfCoverage = Math.min(15, Math.max(0, body.lackOfCoverage ?? 0));
  const shelfLife = Math.min(15, Math.max(0, body.shelfLife ?? 0));
  const careerContext = Math.min(10, Math.max(0, body.careerContext ?? 0));
  const discoverability = Math.min(10, Math.max(0, body.discoverability ?? 0));
  const editorialConfidence = Math.min(5, Math.max(0, body.editorialConfidence ?? 0));
  const total = comedyDistinction + audienceEnthusiasm + lackOfCoverage + shelfLife +
    careerContext + discoverability + editorialConfidence;

  const [existing] = await db.select().from(scoresTable).where(eq(scoresTable.candidateId, candidateId));

  let score: typeof scoresTable.$inferSelect;
  if (existing) {
    const [updated] = await db.update(scoresTable).set({
      comedyDistinction, audienceEnthusiasm, lackOfCoverage, shelfLife,
      careerContext, discoverability, editorialConfidence, total,
      editorNotes: body.editorNotes ?? existing.editorNotes,
      updatedAt: new Date(),
    }).where(eq(scoresTable.candidateId, candidateId)).returning();
    score = updated;
  } else {
    const [created] = await db.insert(scoresTable).values({
      candidateId, comedyDistinction, audienceEnthusiasm, lackOfCoverage, shelfLife,
      careerContext, discoverability, editorialConfidence, total,
      editorNotes: body.editorNotes,
    }).returning();
    score = created;
  }

  // Advance candidate to drafting status
  await db.update(candidatesTable)
    .set({ status: "drafting", updatedAt: new Date() })
    .where(eq(candidatesTable.id, candidateId));

  res.json(serializeScore(score));
});

export default router;
