import { Router, type IRouter } from "express";
import { db, candidatesTable, articlesTable, articleRevisionsTable, scoresTable, researchPacketsTable, editorialMemoryTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import slugify from "slugify";
import { requireAuth } from "../lib/auth";
import { generateArticleDraft } from "../lib/ai";

const router: IRouter = Router();

function parseId(p: string | string[]) {
  return parseInt(Array.isArray(p) ? p[0] : p, 10);
}

function serializeArticle(a: typeof articlesTable.$inferSelect) {
  return {
    ...a,
    publishedAt: a.publishedAt?.toISOString() ?? null,
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  };
}

async function saveRevision(articleId: number, headline: string | null, content: string | null, note: string) {
  await db.insert(articleRevisionsTable).values({ articleId, headline, content, revisionNote: note });
}

router.get("/candidates/:id/article", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const [article] = await db.select().from(articlesTable).where(eq(articlesTable.candidateId, candidateId));
  if (!article) { res.status(404).json({ error: "No article for this candidate" }); return; }
  res.json(serializeArticle(article));
});

router.post("/candidates/:id/article/generate", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const { format = "full_review", angle = "", instructions = "" } = req.body as {
    format?: string; angle?: string; instructions?: string;
  };

  const [candidate, scoreRow, packetRow, memoryEntries] = await Promise.all([
    db.select().from(candidatesTable).where(eq(candidatesTable.id, candidateId)).then((r) => r[0]),
    db.select().from(scoresTable).where(eq(scoresTable.candidateId, candidateId)).then((r) => r[0]),
    db.select().from(researchPacketsTable).where(eq(researchPacketsTable.candidateId, candidateId)).then((r) => r[0]),
    db.select().from(editorialMemoryTable).where(eq(editorialMemoryTable.approved, true)),
  ]);

  if (!candidate) { res.status(404).json({ error: "Candidate not found" }); return; }

  const researchText = packetRow
    ? [packetRow.factualSummary, packetRow.careerContext, packetRow.whyOverlooked, packetRow.distinctiveQualities].filter(Boolean).join("\n\n")
    : "";
  const totalScore = scoreRow?.total ?? 0;
  const angleText = angle || candidate.suggestedAngle || "";

  const draft = await generateArticleDraft(
    candidate, researchText, format, `${angleText}\n${instructions}`.trim(), totalScore, memoryEntries
  );

  // Upsert article
  const [existing] = await db.select().from(articlesTable).where(eq(articlesTable.candidateId, candidateId));
  let article: typeof articlesTable.$inferSelect;

  if (existing) {
    await saveRevision(existing.id, existing.headline, existing.content, "Pre-generation snapshot");
    const [updated] = await db.update(articlesTable).set({
      format: format as any,
      headlineOptions: draft.headlineOptions,
      headline: draft.headline,
      searchTitle: draft.searchTitle,
      metaDescription: draft.metaDescription,
      openingHook: draft.openingHook,
      content: draft.content,
      keyTakeaway: draft.keyTakeaway,
      disclosureNote: draft.disclosureNote,
      status: "draft",
      updatedAt: new Date(),
    }).where(eq(articlesTable.id, existing.id)).returning();
    article = updated;
  } else {
    const [created] = await db.insert(articlesTable).values({
      candidateId,
      format: format as any,
      headlineOptions: draft.headlineOptions,
      headline: draft.headline,
      searchTitle: draft.searchTitle,
      metaDescription: draft.metaDescription,
      openingHook: draft.openingHook,
      content: draft.content,
      keyTakeaway: draft.keyTakeaway,
      disclosureNote: draft.disclosureNote,
      status: "draft",
    }).returning();
    article = created;
  }

  // Advance candidate
  await db.update(candidatesTable)
    .set({ status: "awaiting_approval", updatedAt: new Date() })
    .where(eq(candidatesTable.id, candidateId));

  res.json(serializeArticle(article));
});

router.patch("/candidates/:id/article/save", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const body = req.body as {
    headline?: string; searchTitle?: string; metaDescription?: string;
    openingHook?: string; content?: string; keyTakeaway?: string;
    slug?: string; disclosureNote?: string;
  };

  const [article] = await db.select().from(articlesTable).where(eq(articlesTable.candidateId, candidateId));
  if (!article) { res.status(404).json({ error: "Article not found" }); return; }

  await saveRevision(article.id, article.headline, article.content, "Manual save");
  const [updated] = await db.update(articlesTable)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(articlesTable.id, article.id))
    .returning();

  res.json(serializeArticle(updated));
});

router.post("/candidates/:id/article/approve", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const [article] = await db.select().from(articlesTable).where(eq(articlesTable.candidateId, candidateId));
  if (!article) { res.status(404).json({ error: "Article not found" }); return; }

  const [updated] = await db.update(articlesTable)
    .set({ status: "approved", updatedAt: new Date() })
    .where(eq(articlesTable.id, article.id)).returning();
  await db.update(candidatesTable)
    .set({ status: "approved", updatedAt: new Date() })
    .where(eq(candidatesTable.id, candidateId));

  res.json(serializeArticle(updated));
});

router.post("/candidates/:id/article/reject", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const [article] = await db.select().from(articlesTable).where(eq(articlesTable.candidateId, candidateId));
  if (!article) { res.status(404).json({ error: "Article not found" }); return; }

  const [updated] = await db.update(articlesTable)
    .set({ status: "rejected", updatedAt: new Date() })
    .where(eq(articlesTable.id, article.id)).returning();
  await db.update(candidatesTable)
    .set({ status: "awaiting_approval", updatedAt: new Date() })
    .where(eq(candidatesTable.id, candidateId));

  res.json(serializeArticle(updated));
});

router.post("/candidates/:id/article/publish", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const [article] = await db.select().from(articlesTable).where(eq(articlesTable.candidateId, candidateId));
  if (!article) { res.status(404).json({ error: "Article not found" }); return; }
  if (article.status !== "approved") { res.status(400).json({ error: "Article must be approved before publishing" }); return; }

  let slug = article.slug;
  if (!slug) {
    const base = slugify(article.headline || `special-${candidateId}`, { lower: true, strict: true });
    slug = `${base}-${candidateId}`;
  }

  const [updated] = await db.update(articlesTable)
    .set({ status: "published", slug, publishedAt: new Date(), updatedAt: new Date() })
    .where(eq(articlesTable.id, article.id)).returning();
  await db.update(candidatesTable)
    .set({ status: "published", updatedAt: new Date() })
    .where(eq(candidatesTable.id, candidateId));

  res.json(serializeArticle(updated));
});

router.get("/candidates/:id/article/revisions", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const [article] = await db.select().from(articlesTable).where(eq(articlesTable.candidateId, candidateId));
  if (!article) { res.status(404).json({ error: "Article not found" }); return; }

  const revisions = await db.select().from(articleRevisionsTable)
    .where(eq(articleRevisionsTable.articleId, article.id))
    .orderBy(desc(articleRevisionsTable.createdAt));

  res.json(revisions.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })));
});

export default router;
