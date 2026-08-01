import { Router, type IRouter } from "express";
import { db, projectsTable, articlesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import slugify from "slugify";
import {
  GetArticleParams,
  GetArticleResponse,
  UpdateArticleParams,
  UpdateArticleBody,
  UpdateArticleResponse,
  PublishArticleParams,
  PublishArticleResponse,
  GetPublicArticleParams,
  GetPublicArticleResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function parseId(param: string | string[]): number {
  const raw = Array.isArray(param) ? param[0] : param;
  return parseInt(raw, 10);
}

function serializeArticle(article: typeof articlesTable.$inferSelect) {
  return {
    ...article,
    publishedAt: article.publishedAt?.toISOString() ?? null,
    createdAt: article.createdAt.toISOString(),
    updatedAt: article.updatedAt.toISOString(),
  };
}

router.get("/projects/:id/article", async (req, res): Promise<void> => {
  const params = GetArticleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const id = parseId(req.params.id);
  const [article] = await db
    .select()
    .from(articlesTable)
    .where(eq(articlesTable.projectId, id));

  if (!article) {
    res.status(404).json({ error: "Article not found for this project" });
    return;
  }

  res.json(GetArticleResponse.parse(serializeArticle(article)));
});

router.patch("/projects/:id/article", async (req, res): Promise<void> => {
  const params = UpdateArticleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const parsed = UpdateArticleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const id = parseId(req.params.id);
  const [article] = await db
    .select()
    .from(articlesTable)
    .where(eq(articlesTable.projectId, id));

  if (!article) {
    res.status(404).json({ error: "Article not found for this project" });
    return;
  }

  const updates: Partial<typeof article> = { updatedAt: new Date() };
  if (parsed.data.headline !== undefined) updates.headline = parsed.data.headline;
  if (parsed.data.content !== undefined) updates.content = parsed.data.content;

  const [updated] = await db
    .update(articlesTable)
    .set(updates)
    .where(eq(articlesTable.id, article.id))
    .returning();

  res.json(UpdateArticleResponse.parse(serializeArticle(updated)));
});

router.post("/projects/:id/article/publish", async (req, res): Promise<void> => {
  const params = PublishArticleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const id = parseId(req.params.id);
  const [article] = await db
    .select()
    .from(articlesTable)
    .where(eq(articlesTable.projectId, id));

  if (!article) {
    res.status(404).json({ error: "Article not found for this project" });
    return;
  }

  // Generate slug from headline if not already set
  let slug = article.slug;
  if (!slug) {
    const headline = article.headline || `comedy-special-${id}`;
    const baseSlug = slugify(headline, { lower: true, strict: true });
    // Ensure uniqueness with project ID suffix
    slug = `${baseSlug}-${id}`;
  }

  const [published] = await db
    .update(articlesTable)
    .set({
      published: true,
      publishedAt: new Date(),
      slug,
      updatedAt: new Date(),
    })
    .where(eq(articlesTable.id, article.id))
    .returning();

  res.json(PublishArticleResponse.parse(serializeArticle(published)));
});

// Public article route — no auth required
router.get("/articles/:slug", async (req, res): Promise<void> => {
  const params = GetPublicArticleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid slug" });
    return;
  }

  const slug = Array.isArray(req.params.slug) ? req.params.slug[0] : req.params.slug;

  const [article] = await db
    .select()
    .from(articlesTable)
    .where(eq(articlesTable.slug, slug));

  if (!article || !article.published) {
    res.status(404).json({ error: "Article not found" });
    return;
  }

  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, article.projectId));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const response = {
    article: serializeArticle(article),
    project: {
      ...project,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
      hasArticle: true,
      hasPublishedArticle: true,
      hasSocialContent: false,
    },
  };

  res.json(GetPublicArticleResponse.parse(response));
});

export default router;
