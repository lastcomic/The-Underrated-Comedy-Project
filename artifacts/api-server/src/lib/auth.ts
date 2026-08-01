import { type Request, type Response, type NextFunction } from "express";

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (req.session?.authenticated) {
    next();
    return;
  }
  res.status(401).json({ error: "Unauthorized" });
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "underrated2024";
}
