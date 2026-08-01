import { Router, type IRouter } from "express";
import { db, projectsTable, articlesTable, socialContentTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  GetSocialContentParams,
  GetSocialContentResponse,
  GenerateSocialContentParams,
  GenerateSocialContentResponse,
} from "@workspace/api-zod";
import { generateSocialContent } from "../lib/ai";

const router: IRouter = Router();

function parseId(param: string | string[]): number {
  const raw = Array.isArray(param) ? param[0] : param;
  return parseInt(raw, 10);
}

function serializeSocial(social: typeof socialContentTable.$inferSelect) {
  return {
    ...social,
    createdAt: social.createdAt.toISOString(),
    updatedAt: social.updatedAt.toISOString(),
  };
}

router.get("/projects/:id/social", async (req, res): Promise<void> => {
  const params = GetSocialContentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid project ID" });
    return;
  }

  const id = parseId(req.params.id);
  const [social] = await db
    .select()
    .from(socialContentTable)
    .where(eq(socialContentTable.projectId, id));

  if (!social) {
    res.status(404).json({ error: "Social content not found for this project" });
    return;
  }

  res.json(GetSocialContentResponse.parse(serializeSocial(social)));
});

router.post("/projects/:id/social/generate", async (req, res): Promise<void> => {
  const params = GenerateSocialContentParams.safeParse(req.params);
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

  const [article] = await db
    .select()
    .from(articlesTable)
    .where(eq(articlesTable.projectId, id));

  const generated = await generateSocialContent(
    project.title || "Comedy Special",
    project.channelName || "Unknown Comedian",
    article?.headline || project.title || "Comedy Special",
    article?.content || "",
    project.underratedScore || 0,
    article?.slug || null,
  );

  const [existing] = await db
    .select()
    .from(socialContentTable)
    .where(eq(socialContentTable.projectId, id));

  let social: typeof socialContentTable.$inferSelect;

  if (existing) {
    const [updated] = await db
      .update(socialContentTable)
      .set({
        twitterThread: generated.twitterThread,
        instagramCaption: generated.instagramCaption,
        teaserBlurb: generated.teaserBlurb,
        updatedAt: new Date(),
      })
      .where(eq(socialContentTable.id, existing.id))
      .returning();
    social = updated;
  } else {
    const [inserted] = await db
      .insert(socialContentTable)
      .values({
        projectId: id,
        twitterThread: generated.twitterThread,
        instagramCaption: generated.instagramCaption,
        teaserBlurb: generated.teaserBlurb,
      })
      .returning();
    social = inserted;
  }

  res.json(GenerateSocialContentResponse.parse(serializeSocial(social)));
});

export default router;
