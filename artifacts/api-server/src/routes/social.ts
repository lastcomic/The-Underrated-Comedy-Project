import { Router, type IRouter } from "express";
import { db, socialAssetsTable, articlesTable, candidatesTable, scoresTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { generateSocialAssets } from "../lib/ai";

const router: IRouter = Router();

function parseId(p: string | string[]) {
  return parseInt(Array.isArray(p) ? p[0] : p, 10);
}

function serializeAsset(a: typeof socialAssetsTable.$inferSelect) {
  return { ...a, createdAt: a.createdAt.toISOString(), updatedAt: a.updatedAt.toISOString() };
}

router.get("/candidates/:id/social", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const [article] = await db.select().from(articlesTable).where(eq(articlesTable.candidateId, candidateId));
  if (!article) { res.status(404).json({ error: "No article for this candidate" }); return; }

  const assets = await db.select().from(socialAssetsTable).where(eq(socialAssetsTable.articleId, article.id));
  res.json(assets.map(serializeAsset));
});

router.post("/candidates/:id/social/generate", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);

  const [candidate, article, scoreRow] = await Promise.all([
    db.select().from(candidatesTable).where(eq(candidatesTable.id, candidateId)).then((r) => r[0]),
    db.select().from(articlesTable).where(eq(articlesTable.candidateId, candidateId)).then((r) => r[0]),
    db.select().from(scoresTable).where(eq(scoresTable.candidateId, candidateId)).then((r) => r[0]),
  ]);

  if (!candidate || !article) {
    res.status(404).json({ error: "Candidate or article not found" });
    return;
  }

  const generated = await generateSocialAssets(
    article.headline || candidate.title || "Comedy Special",
    article.content || "",
    candidate.specialTitle || candidate.title || "Comedy Special",
    candidate.comedianName || candidate.channelName || "Unknown Comedian",
    scoreRow?.total ?? 0,
    article.slug || null,
  );

  // Delete old assets and insert new ones
  await db.delete(socialAssetsTable).where(eq(socialAssetsTable.articleId, article.id));
  const inserted = generated.length > 0
    ? await db.insert(socialAssetsTable).values(
        generated.map((g) => ({
          articleId: article.id,
          type: g.type as any,
          content: g.content,
          status: "draft" as const,
        }))
      ).returning()
    : [];

  res.json(inserted.map(serializeAsset));
});

export default router;
