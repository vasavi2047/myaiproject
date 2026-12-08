import { Router } from "express";
import { authenticate, requireTenant } from "../middleware/auth.js";
const router = Router();
router.use(authenticate, requireTenant);
router.get("/context", (req, res) => res.json({ success: true, data: { organizationId: req.tenant.organizationId, membershipId: req.tenant.membershipId, role: req.tenant.role } }));
router.get("/health", (req, res) => res.json({ success: true, data: { tenantScoped: true, organizationId: req.tenant.organizationId } }));
export default router;