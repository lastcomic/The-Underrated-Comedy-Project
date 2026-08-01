import { Router, type IRouter } from "express";
import { db, editorialMemoryTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

function parseId(p: string | string[]) {
  return parseInt(Array.isArray(p) ? p[0] : p, 10);
}

function serializeMem(m: typeof editorialMemoryTable.$inferSelect) {
  return { ...m, createdAt: m.createdAt.toISOString(), updatedAt: m.updatedAt.toISOString() };
}

router.get("/memory", requireAuth, async (req, res): Promise<void> => {
  const entries = await db.select().from(editorialMemoryTable).orderBy(desc(editorialMemoryTable.createdAt));
  res.json(entries.map(serializeMem));
});

router.post("/memory", requireAuth, async (req, res): Promise<void> => {
  const { category, lesson, example } = req.body as {
    category?: string; lesson?: string; example?: string;
  };
  if (!category || !lesson) {
    res.status(400).json({ error: "category and lesson are required" });
    return;
  }
  const [created] = await db.insert(editorialMemoryTable).values({
    category: category as any,
    lesson,
    example: example || null,
    approved: true,
  }).returning();
  res.status(201).json(serializeMem(created));
});

router.delete("/memory/:id", requireAuth, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const [deleted] = await db.delete(editorialMemoryTable).where(eq(editorialMemoryTable.id, id)).returning();
  if (!deleted) { res.status(404).json({ error: "Not found" }); return; }
  res.sendStatus(204);
});

export default router;
