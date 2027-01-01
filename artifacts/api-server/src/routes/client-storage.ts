import { Router, type IRouter, type Request, type Response } from "express";
import { and, eq } from "drizzle-orm";
import { z } from "../../../../lib/api-zod/node_modules/zod/index.js";
import { clientStorageTable, db } from "@workspace/db";
import { getAdminUser } from "../lib/admin-access";

const router: IRouter = Router();
const MAX_VALUE_BYTES = 12 * 1024 * 1024;
const scopeSchema = z.string().trim().regex(/^[a-zA-Z0-9_-]{1,64}$/).default("shared");
const entrySchema = z.object({
  key: z.string().min(1).max(512),
  value: z.string().max(MAX_VALUE_BYTES),
});

// Keys holding private admin data (quotes, letters, certificates, clients,
// accounts...). Only the signed-in admin may write them; everyone else can
// still read the public catalog keys the site needs (products, plants,
// settings, landscape boards...). Writes of non-private keys stay open so
// public tools (landscape board, guest plans) keep working for visitors.
const PRIVATE_KEY_PATTERNS = [
  /^qadri-quotes$/i,
  /^qadri-official-letters$/i,
  /^qadri-experience-certificat/i,
  /^qadri-admin-clients/i,
  /^qadri-user-accounts/i,
  /^qadri-current-user/i,
  /^qadri-store-orders/i,
  /^qadri-quote-requests/i,
  /^qadri-export-invoices/i,
  /^qadri-admin-document-trash/i,
  /^source:/i,
];

function isPrivateKey(key: string): boolean {
  return PRIVATE_KEY_PATTERNS.some((pattern) => pattern.test(key));
}

async function requireAdminForPrivateKeys(req: Request, res: Response, keys: string[]): Promise<boolean> {
  if (!keys.some(isPrivateKey)) return true;
  const admin = await getAdminUser(req);
  if (admin) return true;
  res.status(401).json({ error: "هذه البيانات خاصة بالإدارة. سجّل الدخول بحساب المشرف أولًا." });
  return false;
}

function parseScope(value: unknown): string {
  const parsed = scopeSchema.safeParse(value ?? "shared");
  return parsed.success ? parsed.data : "shared";
}

function storageUnavailable(res: Response, error: unknown): void {
  console.error("Client storage database request failed", error instanceof Error ? error.message : error);
  res.status(503).json({ error: "قاعدة البيانات غير متاحة مؤقتًا، سيُعاد الاتصال تلقائيًا." });
}

router.get("/client-storage", async (req, res): Promise<void> => {
  const scope = parseScope(req.query.scope);
  try {
    const entries = await db
      .select({ key: clientStorageTable.storageKey, value: clientStorageTable.storageValue })
      .from(clientStorageTable)
      .where(eq(clientStorageTable.scope, scope));
    res.json({ scope, entries });
  } catch (error) {
    storageUnavailable(res, error);
  }
});

router.put("/client-storage", async (req, res): Promise<void> => {
  const scope = parseScope(req.body?.scope);
  const parsed = entrySchema.safeParse(req.body?.entry ?? req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid storage entry" });
    return;
  }
  if (!(await requireAdminForPrivateKeys(req, res, [parsed.data.key]))) return;

  try {
    await db
      .insert(clientStorageTable)
      .values({
        scope,
        storageKey: parsed.data.key,
        storageValue: parsed.data.value,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [clientStorageTable.scope, clientStorageTable.storageKey],
        set: {
          storageValue: parsed.data.value,
          updatedAt: new Date(),
        },
      });

    res.status(204).end();
  } catch (error) {
    storageUnavailable(res, error);
  }
});

router.put("/client-storage/bulk", async (req, res): Promise<void> => {
  const scope = parseScope(req.body?.scope);
  const parsed = z.array(entrySchema).max(500).safeParse(req.body?.entries);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid storage entries" });
    return;
  }
  // Allow the batch when it contains no private keys, or when the caller is
  // the signed-in admin. Public batches keep working for guest tools.
  if (!(await requireAdminForPrivateKeys(req, res, parsed.data.map((entry) => entry.key)))) return;

  try {
    await db.transaction(async (tx) => {
      for (const entry of parsed.data) {
        await tx
          .insert(clientStorageTable)
          .values({
            scope,
            storageKey: entry.key,
            storageValue: entry.value,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [clientStorageTable.scope, clientStorageTable.storageKey],
            set: {
              storageValue: entry.value,
              updatedAt: new Date(),
            },
          });
      }
    });

    res.status(204).end();
  } catch (error) {
    storageUnavailable(res, error);
  }
});

router.delete("/client-storage", async (req, res): Promise<void> => {
  const scope = parseScope(req.query.scope);
  const key = typeof req.query.key === "string" ? req.query.key : "";
  if (!key || key.length > 512) {
    res.status(400).json({ error: "A valid storage key is required" });
    return;
  }
  if (!(await requireAdminForPrivateKeys(req, res, [key]))) return;

  try {
    await db
      .delete(clientStorageTable)
      .where(and(eq(clientStorageTable.scope, scope), eq(clientStorageTable.storageKey, key)));
    res.status(204).end();
  } catch (error) {
    storageUnavailable(res, error);
  }
});

export default router;
