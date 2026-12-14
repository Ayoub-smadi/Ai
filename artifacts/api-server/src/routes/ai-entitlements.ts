import { Router, type IRouter } from "express";
import { accountKeyFrom, getEntitlementStatus } from "../lib/ai-entitlements";

const router: IRouter = Router();

router.get("/ai-entitlements/status", async (req, res): Promise<void> => {
  const accountKey = accountKeyFrom(req.query.accountId);
  if (!accountKey) {
    res.status(400).json({ error: "ACCOUNT_REQUIRED" });
    return;
  }
  res.setHeader("Cache-Control", "no-store");
  res.json(await getEntitlementStatus(accountKey));
});

export default router;
