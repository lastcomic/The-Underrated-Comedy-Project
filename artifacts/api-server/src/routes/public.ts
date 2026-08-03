import { Router, type IRouter } from "express";
import { db, articlesTable, candidatesTable, scoresTable, newsletterSubscribersTable, sourcesTable } from "@workspace/db";
import { eq, desc, count } from "drizzle-orm";

const router: IRouter = Router();

router.get("/pub/articles", async (req, res): Promise<void> => {
  const limit = Math.min(parseInt((req.query.limit as string) || "20", 10), 50);
  const offset = parseInt((req.query.offset as string) || "0", 10);

  const allPublished = await db.select().from(articlesTable)
    .where(eq(articlesTable.status, "published"))
    .orderBy(desc(articlesTable.publishedAt));

  const total = allPublished.length;
  const page = allPublished.slice(offset, offset + limit);

  const candidateIds = [...new Set(page.map((a) => a.candidateId))];
  const scoreIds = [...candidateIds];

  const [candidates, scores] = await Promise.all([
    candidateIds.length > 0
      ? db.select().from(candidatesTable)
      : Promise.resolve([]),
    scoreIds.length > 0
      ? db.select().from(scoresTable)
      : Promise.resolve([]),
  ]);

  const candidateMap = new Map(candidates.map((c) => [c.id, c]));
  const scoreMap = new Map(scores.map((s) => [s.candidateId, s]));

  const articles = page.map((article) => {
    const candidate = candidateMap.get(article.candidateId);
    const score = scoreMap.get(article.candidateId);
    return {
      slug: article.slug!,
      headline: article.headline || "",
      metaDescription: article.metaDescription || null,
      openingHook: article.openingHook || null,
      publishedAt: article.publishedAt!.toISOString(),
      candidateId: article.candidateId,
      specialTitle: candidate?.specialTitle || candidate?.title || null,
      comedianName: candidate?.comedianName || candidate?.channelName || null,
      thumbnailUrl: candidate?.thumbnailUrl || null,
      underratedScore: score?.total ?? null,
    };
  });

  res.json({ articles, total });
});

router.get("/pub/articles/:slug", async (req, res): Promise<void> => {
  const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;

  const [article] = await db.select().from(articlesTable)
    .where(eq(articlesTable.slug, slug));

  if (!article || article.status !== "published") {
    res.status(404).json({ error: "Article not found" });
    return;
  }

  const [candidate, sources] = await Promise.all([
    db.select().from(candidatesTable).where(eq(candidatesTable.id, article.candidateId)).then(r => r[0]),
    db.select().from(sourcesTable).where(eq(sourcesTable.candidateId, article.candidateId)),
  ]);

  if (!candidate) {
    res.status(404).json({ error: "Candidate not found" });
    return;
  }

  // Only expose verified or url-bearing sources on the public page; never private notes
  const publicSources = sources
    .filter(s => s.url && s.title)
    .map(s => ({
      id: s.id,
      url: s.url,
      title: s.title,
      publisher: s.publisher,
      pubDate: s.pubDate,
      verified: s.verified,
    }));

  res.json({
    article: {
      ...article,
      publishedAt: article.publishedAt?.toISOString() ?? null,
      createdAt: article.createdAt.toISOString(),
      updatedAt: article.updatedAt.toISOString(),
    },
    candidate: {
      ...candidate,
      createdAt: candidate.createdAt.toISOString(),
      updatedAt: candidate.updatedAt.toISOString(),
    },
    sources: publicSources,
  });
});

router.get("/pub/stats", async (req, res): Promise<void> => {
  const [publishedResult] = await db
    .select({ n: count() })
    .from(articlesTable)
    .where(eq(articlesTable.status, "published"));
  res.json({ publishedCount: publishedResult?.n ?? 0 });
});

router.post("/pub/newsletter", async (req, res): Promise<void> => {
  const { email, name } = req.body as { email?: string; name?: string };
  if (!email || !email.includes("@")) {
    res.status(400).json({ success: false, message: "Valid email is required" });
    return;
  }

  try {
    await db.insert(newsletterSubscribersTable).values({ email: email.toLowerCase().trim(), name: name || null });
    res.json({ success: true, message: "You're on the list. We'll be in touch." });
  } catch (err: any) {
    if (err?.code === "23505") {
      // Unique constraint violation — already subscribed
      res.json({ success: true, message: "You're already subscribed." });
    } else {
      throw err;
    }
  }
});

export default router;
