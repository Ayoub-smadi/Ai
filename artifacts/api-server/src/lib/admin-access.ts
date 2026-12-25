import { createClient } from "@supabase/supabase-js";
import type { Request } from "express";

type VerifiedUser = { id: string; email: string | null };
type TokenVerifier = (token: string) => Promise<VerifiedUser | null>;

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin = supabaseUrl && serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })
  : null;
const adminEmail = (process.env.ADMIN_EMAIL || "smadiayoub1@gmail.com").trim().toLowerCase();

export function isConfiguredAdminEmail(email: unknown, configuredEmail = adminEmail): boolean {
  return typeof email === "string" && email.trim().toLowerCase() === configuredEmail.trim().toLowerCase();
}

async function verifySupabaseToken(token: string): Promise<VerifiedUser | null> {
  if (!supabaseAdmin) return null;
  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user?.id) return null;
    return { id: data.user.id, email: data.user.email ?? null };
  } catch {
    return null;
  }
}

export async function resolveAdminUser(
  authorizationHeader: string | undefined,
  verifyToken: TokenVerifier = verifySupabaseToken,
): Promise<Pick<VerifiedUser, "id"> | null> {
  const match = authorizationHeader?.match(/^Bearer\s+(\S+)$/i);
  const token = match?.[1];
  if (!token) return null;
  try {
    const user = await verifyToken(token);
    if (!user?.id || !isConfiguredAdminEmail(user.email)) return null;
    return { id: user.id };
  } catch {
    return null;
  }
}

export function getAdminUser(req: Pick<Request, "get">): Promise<Pick<VerifiedUser, "id"> | null> {
  return resolveAdminUser(req.get("Authorization"));
}
