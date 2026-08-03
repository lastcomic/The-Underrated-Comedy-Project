import { Router, type IRouter } from "express";
import { db, candidatesTable, researchPacketsTable, sourcesTable } from "@workspace/db";
import { eq, and, isNotNull } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { generateResearchPacket, recommendScore } from "../lib/ai";
import { scoresTable } from "@workspace/db";

const router: IRouter = Router();

function parseId(p: string | string[]) {
  return parseInt(Array.isArray(p) ? p[0] : p, 10);
}

async function getPacketWithSources(packetId: number) {
  const [packet] = await db.select().from(researchPacketsTable).where(eq(researchPacketsTable.id, packetId));
  if (!packet) return null;
  const sources = await db.select().from(sourcesTable).where(eq(sourcesTable.researchPacketId, packetId));
  return {
    ...packet,
    sources: sources.map((s) => ({ ...s, retrievedAt: s.retrievedAt.toISOString() })),
    createdAt: packet.createdAt.toISOString(),
    updatedAt: packet.updatedAt.toISOString(),
  };
}

router.get("/candidates/:id/research-packet", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const [packet] = await db.select().from(researchPacketsTable).where(eq(researchPacketsTable.candidateId, candidateId));
  if (!packet) { res.status(404).json({ error: "Research packet not found" }); return; }
  res.json(await getPacketWithSources(packet.id));
});

router.post("/candidates/:id/research", requireAuth, async (req, res): Promise<void> => {
  const candidateId = parseId(req.params.id);
  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, candidateId));
  if (!candidate) { res.status(404).json({ error: "Candidate not found" }); return; }

  // Mark candidate as researching
  await db.update(candidatesTable)
    .set({ status: "researching", updatedAt: new Date() })
    .where(eq(candidatesTable.id, candidateId));

  try {
    const result = await generateResearchPacket(candidate);

    // Upsert research packet
    const [existingPacket] = await db.select().from(researchPacketsTable).where(eq(researchPacketsTable.candidateId, candidateId));

    let packetId: number;
    if (existingPacket) {
      await db.update(researchPacketsTable).set({
        factualSummary: result.factualSummary,
        careerContext: result.careerContext,
        releaseContext: result.releaseContext,
        existingCoverage: result.existingCoverage,
        viewerReactionThemes: result.viewerReactionThemes,
        distinctiveQualities: result.distinctiveQualities,
        whyOverlooked: result.whyOverlooked,
        idealAudience: result.idealAudience,
        comparablePerformers: result.comparablePerformers,
        potentialAngles: result.potentialAngles,
        claimsRequiringVerification: result.claimsRequiringVerification,
        updatedAt: new Date(),
      }).where(eq(researchPacketsTable.id, existingPacket.id));
      // Delete only AI-generated sources (those with researchPacketId set), keeping manually added ones
      await db.delete(sourcesTable).where(
        and(eq(sourcesTable.researchPacketId, existingPacket.id), isNotNull(sourcesTable.researchPacketId))
      );
      packetId = existingPacket.id;
    } else {
      const [newPacket] = await db.insert(researchPacketsTable).values({
        candidateId,
        factualSummary: result.factualSummary,
        careerContext: result.careerContext,
        releaseContext: result.releaseContext,
        existingCoverage: result.existingCoverage,
        viewerReactionThemes: result.viewerReactionThemes,
        distinctiveQualities: result.distinctiveQualities,
        whyOverlooked: result.whyOverlooked,
        idealAudience: result.idealAudience,
        comparablePerformers: result.comparablePerformers,
        potentialAngles: result.potentialAngles,
        claimsRequiringVerification: result.claimsRequiringVerification,
      }).returning();
      packetId = newPacket.id;
    }

    // Insert AI-generated sources (set both candidateId and researchPacketId)
    if (result.sources.length > 0) {
      await db.insert(sourcesTable).values(
        result.sources.map((s) => ({ candidateId, researchPacketId: packetId, url: s.url, title: s.title }))
      );
    }

    // Generate AI score recommendation
    const researchText = [result.factualSummary, result.careerContext, result.whyOverlooked].join("\n");
    const scoreRec = await recommendScore(candidate, researchText);

    // Upsert score
    const [existingScore] = await db.select().from(scoresTable).where(eq(scoresTable.candidateId, candidateId));
    if (existingScore) {
      await db.update(scoresTable).set({
        aiRecommended: scoreRec.total,
        updatedAt: new Date(),
      }).where(eq(scoresTable.candidateId, candidateId));
    } else {
      await db.insert(scoresTable).values({
        candidateId,
        comedyDistinction: scoreRec.comedyDistinction,
        audienceEnthusiasm: scoreRec.audienceEnthusiasm,
        lackOfCoverage: scoreRec.lackOfCoverage,
        shelfLife: scoreRec.shelfLife,
        careerContext: scoreRec.careerContext,
        discoverability: scoreRec.discoverability,
        editorialConfidence: scoreRec.editorialConfidence,
        total: scoreRec.total,
        aiRecommended: scoreRec.total,
        editorNotes: scoreRec.rationale,
      });
    }

    // Advance candidate status
    await db.update(candidatesTable)
      .set({ status: "scoring", updatedAt: new Date() })
      .where(eq(candidatesTable.id, candidateId));

    res.json(await getPacketWithSources(packetId));
  } catch (err) {
    req.log.error({ err, candidateId }, "Research failed");
    await db.update(candidatesTable)
      .set({ status: "inbox", updatedAt: new Date() })
      .where(eq(candidatesTable.id, candidateId));
    res.status(502).json({ error: "AI research failed. Please try again." });
  }
});

export default router;
