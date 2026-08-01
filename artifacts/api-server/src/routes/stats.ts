import { Router, type IRouter } from "express";
import { db, projectsTable, articlesTable } from "@workspace/db";
import { eq, desc, avg } from "drizzle-orm";
import { GetDashboardStatsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/stats", async (req, res): Promise<void> => {
  const [projects, articles, scoreResult] = await Promise.all([
    db.select().from(projectsTable).orderBy(desc(projectsTable.createdAt)),
    db.select().from(articlesTable).where(eq(articlesTable.published, true)),
    db.select({ avgScore: avg(projectsTable.underratedScore) }).from(projectsTable),
  ]);

  // Build recent projects with hasArticle/etc flags
  const projectIds = projects.map((p) => p.id);
  const allArticles = projectIds.length > 0
    ? await db.select().from(articlesTable)
    : [];

  const articlesByProject = new Map(allArticles.map((a) => [a.projectId, a]));

  const recentProjects = projects.slice(0, 10).map((project) => {
    const article = articlesByProject.get(project.id);
    return {
      ...project,
      createdAt: project.createdAt.toISOString(),
      updatedAt: project.updatedAt.toISOString(),
      hasArticle: !!article,
      hasPublishedArticle: !!article?.published,
      hasSocialContent: false,
    };
  });

  const avgScore = scoreResult[0]?.avgScore;

  const response = {
    totalProjects: projects.length,
    publishedArticles: articles.length,
    avgUnderratedScore: avgScore !== null && avgScore !== undefined ? Number(avgScore) : null,
    recentProjects,
  };

  res.json(GetDashboardStatsResponse.parse(response));
});

export default router;
