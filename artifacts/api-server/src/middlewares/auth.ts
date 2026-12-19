import { createClient } from "@supabase/supabase-js";
import type { Request, Response, NextFunction } from "express";
import { and, eq } from "drizzle-orm";
import { db, workspaceMembersTable } from "@workspace/db";

declare global { namespace Express { interface Request { authUserId?: string; } } }
const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const admin = supabaseUrl && serviceRoleKey ? createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } }) : null;

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.get("Authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!admin || !token) { res.status(401).json({ error: "Sign in to continue." }); return; }
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) { res.status(401).json({ error: "Your session is invalid or expired." }); return; }
  req.authUserId = data.user.id;
  next();
}
export async function getWorkspaceContext(req: Request, res: Response): Promise<{ workspaceId: number; userId: string } | null> {
  const userId = req.authUserId; const workspaceId = Number(req.get("X-Workspace-Id"));
  if (!userId) { res.status(401).json({ error: "Sign in to continue." }); return null; }
  if (!Number.isSafeInteger(workspaceId) || workspaceId < 1) { res.status(400).json({ error: "A valid workspace is required." }); return null; }
  const [membership] = await db.select({ workspaceId: workspaceMembersTable.workspaceId }).from(workspaceMembersTable).where(and(eq(workspaceMembersTable.workspaceId, workspaceId), eq(workspaceMembersTable.userId, userId))).limit(1);
  if (!membership) { res.status(403).json({ error: "You do not have access to this workspace." }); return null; }
  return { workspaceId, userId };
}
