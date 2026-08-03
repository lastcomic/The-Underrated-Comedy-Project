import { Router, type IRouter } from "express";
import { db, candidatesTable, articlesTable, newsletterSubscribersTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { requireAuth, getAdminPassword, createAuthToken, revokeAuthToken, getTokenFromRequest, isValidToken } from "../lib/auth";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

router.post("/admin/login", async (req, res): Promise<void> => {
  const { password } = req.body as { password?: string };
  if (!password || password !== getAdminPassword()) {
    res.status(401).json({ authenticated: false });
    return;
  }
  const token = createAuthToken();
  req.session.authenticated = true;
  res.json({ authenticated: true, token });
});

router.post("/admin/logout", (req, res): void => {
  const token = getTokenFromRequest(req);
  if (token) revokeAuthToken(token);
  req.session.destroy(() => {
    res.json({ authenticated: false });
  });
});

router.get("/admin/me", (req, res): void => {
  const token = getTokenFromRequest(req);
  const authenticated = (token && isValidToken(token)) || !!req.session?.authenticated;
  res.json({ authenticated });
});

router.get("/admin/stats", requireAuth, async (req, res): Promise<void> => {
  const [candidates, publishedArticles, subscribers] = await Promise.all([
    db.select().from(candidatesTable).orderBy(desc(candidatesTable.createdAt)),
    db.select().from(articlesTable).where(eq(articlesTable.status, "published")),
    db.select({ n: count() }).from(newsletterSubscribersTable),
  ]);

  const statusCounts = candidates.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] || 0) + 1;
    return acc;
  }, {});

  res.json({
    totalCandidates: candidates.length,
    inInbox: statusCounts["inbox"] || 0,
    inResearch: (statusCounts["researching"] || 0) + (statusCounts["scoring"] || 0),
    awaitingApproval: statusCounts["awaiting_approval"] || 0,
    published: publishedArticles.length,
    totalSubscribers: subscribers[0]?.n ?? 0,
    recentCandidates: candidates.slice(0, 10).map((c) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    })),
  });
});

export default router;
