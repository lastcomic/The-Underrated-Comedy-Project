import { Router, type IRouter } from "express";
import { db, candidatesTable, sourcesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

function parseId(p: string | string[]) {
  return parseInt(Array.isArray(p) ? p[0] : p, 10);
}

function serializeSource(s: typeof sourcesTable.$inferSelect) {
  return {
    ...s,
    retrievedAt: s.retrievedAt.toISOString(),
  };
}

// GET /candidates/:id/sources — all sources for a candidate (manual + AI-generated)
router.get("/candidates/:id/sources", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const sources = await db.select().from(sourcesTable).where(eq(sourcesTable.candidateId, candidateId));
  res.json(sources.map(serializeSource));
});

// POST /candidates/:id/sources — add a manual source
router.post("/candidates/:id/sources", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const { url, title, publisher, pubDate, notes, verified } = req.body as {
    url: string;
    title?: string;
    publisher?: string;
    pubDate?: string;
    notes?: string;
    verified?: boolean;
  };

  if (!url) { res.status(400).json({ error: "url is required" }); return; }

  // Verify candidate exists
  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, candidateId));
  if (!candidate) { res.status(404).json({ error: "Candidate not found" }); return; }

  const [source] = await db.insert(sourcesTable).values({
    candidateId,
    url,
    title: title || null,
    publisher: publisher || null,
    pubDate: pubDate || null,
    notes: notes || null,
    verified: verified ?? false,
  }).returning();

  res.status(201).json(serializeSource(source));
});

// PATCH /sources/:id — update a source
router.patch("/sources/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const { url, title, publisher, pubDate, notes, verified } = req.body as {
    url?: string;
    title?: string;
    publisher?: string;
    pubDate?: string;
    notes?: string;
    verified?: boolean;
  };

  const [existing] = await db.select().from(sourcesTable).where(eq(sourcesTable.id, id));
  if (!existing) { res.status(404).json({ error: "Source not found" }); return; }

  const updates: Partial<typeof sourcesTable.$inferInsert> = {};
  if (url !== undefined) updates.url = url;
  if (title !== undefined) updates.title = title;
  if (publisher !== undefined) updates.publisher = publisher;
  if (pubDate !== undefined) updates.pubDate = pubDate;
  if (notes !== undefined) updates.notes = notes;
  if (verified !== undefined) updates.verified = verified;

  const [updated] = await db.update(sourcesTable).set(updates).where(eq(sourcesTable.id, id)).returning();
  res.json(serializeSource(updated));
});

// DELETE /sources/:id — delete a source
router.delete("/sources/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [existing] = await db.select().from(sourcesTable).where(eq(sourcesTable.id, id));
  if (!existing) { res.status(404).json({ error: "Source not found" }); return; }
  await db.delete(sourcesTable).where(eq(sourcesTable.id, id));
  res.status(204).end();
});

export default router;
