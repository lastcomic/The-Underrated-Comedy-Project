import { Router, type IRouter } from "express";
import { db, projectsTable, articlesTable, socialContentTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateProjectBody,
  CreateProjectResponse,
  GetProjectParams,
  GetProjectResponse,
  DeleteProjectParams,
  RunPipelineParams,
  RunPipelineResponse,
  ListProjectsResponse,
} from "@workspace/api-zod";
import { extractYouTubeId } from "../lib/youtube";
import { runPipeline } from "../lib/pipeline";

const router: IRouter = Router();

function parseId(param: string | string[]): number {
  const raw = Array.isArray(param) ? param[0] : param;
  return parseInt(raw, 10);
}

async function buildProjectResponse(project: typeof projectsTable.$inferSelect) {
  const [article] = await db
    .select()
    .from(articlesTable)
    .where(eq(articlesTable.projectId, project.id));

  const [social] = await db
    .select()
    .from(socialContentTable)
    .where(eq(socialContentTable.projectId, project.id));

  return {
    ...project,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    hasArticle: !!article,
    hasPublishedArticle: !!article?.published,
    hasSocialContent: !!social,
  };
}

router.get("/projects", async (req, res): Promise<void> => {
  const projects = await db
    .select()
    .from(projectsTable)
    .orderBy(desc(projectsTable.createdAt));

  const results = await Promise.all(projects.map(buildProjectResponse));
  res.json(ListProjectsResponse.parse(results));
});

router.post("/projects", async (req, res): Promise<void> => {
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const youtubeId = extractYouTubeId(parsed.data.youtubeUrl);
  if (!youtubeId) {
    res.status(400).json({ error: "Invalid YouTube URL. Please provide a valid YouTube video link." });
    return;
  }

  const [project] = await db
    .insert(projectsTable)
    .values({
      youtubeUrl: parsed.data.youtubeUrl,
      youtubeId,
      pipelineStatus: "pending",
    })
    .returning();

  const response = await buildProjectResponse(project);
  res.status(201).json(CreateProjectResponse.parse(response));
});

router.get("/projects/:id", async (req, res): Promise<void> => {
  const params = GetProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const id = parseId(req.params.id);
  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const response = await buildProjectResponse(project);
  res.json(GetProjectResponse.parse(response));
});

router.delete("/projects/:id", async (req, res): Promise<void> => {
  const params = DeleteProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const id = parseId(req.params.id);

  // Delete related records first
  await db.delete(articlesTable).where(eq(articlesTable.projectId, id));
  await db.delete(socialContentTable).where(eq(socialContentTable.projectId, id));

  const [deleted] = await db
    .delete(projectsTable)
    .where(eq(projectsTable.id, id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/projects/:id/run", async (req, res): Promise<void> => {
  const params = RunPipelineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const id = parseId(req.params.id);
  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  // Set to running immediately
  const [updated] = await db
    .update(projectsTable)
    .set({ pipelineStatus: "running", updatedAt: new Date() })
    .where(eq(projectsTable.id, id))
    .returning();

  // Fire pipeline in background
  runPipeline(id).catch((err) => {
    req.log.error({ err, projectId: id }, "Unhandled pipeline error");
  });

  const response = await buildProjectResponse(updated);
  res.json(RunPipelineResponse.parse(response));
});

export default router;
