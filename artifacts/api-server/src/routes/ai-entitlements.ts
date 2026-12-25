import { Router, type IRouter } from "express";
import { accountKeyFrom, getEntitlementStatus } from "../lib/ai-entitlements";

import { getAdminUser } from "../lib/admin-access";
import { getAdminEntitlementStatus } from "../lib/admin-entitlements";
const router: IRouter = Router();

router.get("/ai-entitlements/status", async (req, res): Promise<void> => {
  const guestId = req.query.guestId;
  const accountId = req.query.accountId;
  // pino-http logs the request URL when the response completes; never let it capture raw IDs.
  const requestPath = req.path;
  req.url = requestPath;
  req.originalUrl = requestPath;
  res.setHeader("Cache-Control", "no-store");
  if (await getAdminUser(req)) {
    res.json(getAdminEntitlementStatus());
    return;
  }
  const accountKey = accountKeyFrom(guestId) ?? accountKeyFrom(accountId);
  if (!accountKey) {
    res.status(400).json({ error: "ACCOUNT_REQUIRED" });
    return;
  }
  res.json(await getEntitlementStatus(accountKey));
});

export default router;
