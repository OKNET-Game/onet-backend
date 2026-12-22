import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as ctrl from "../controller/auth-controller.js";
import {
  verifySchema,
  refreshSchema,
  validate,
} from "../validator/auth-schema.js";
import { requireAuth } from "../../../middlewares/auth.js"; // sesuaikan jika export default

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
});

// Verifikasi Google ID Token -> return JWT access_token & refresh_token
router.post("/verify", authLimiter, validate(verifySchema), ctrl.verify);

// Perbarui access_token menggunakan refresh_token
router.post("/refresh", validate(refreshSchema), ctrl.refresh);

// Logout (butuh Bearer token valid)
router.post("/logout", requireAuth, ctrl.logout);

export default router;
