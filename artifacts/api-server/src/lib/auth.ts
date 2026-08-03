import { type Request, type Response, type NextFunction } from "express";
import { randomUUID } from "crypto";

// In-memory token store — survives the session, cleared on restart
const validTokens = new Set<string>();

export function createAuthToken(): string {
  const token = randomUUID();
  validTokens.add(token);
  return token;
}

export function revokeAuthToken(token: string): void {
  validTokens.delete(token);
}

export function isValidToken(token: string): boolean {
  return validTokens.has(token);
}

export function getTokenFromRequest(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    return header.slice(7);
  }
  return null;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = getTokenFromRequest(req);
  if (token && isValidToken(token)) {
    next();
    return;
  }
  // Fallback: legacy cookie session
  if (req.session?.authenticated) {
    next();
    return;
  }
  res.status(401).json({ error: "Unauthorized" });
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "underrated2024";
}
